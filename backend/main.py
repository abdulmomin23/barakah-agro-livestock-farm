from __future__ import annotations

import hashlib
import hmac
import json
import math
import os
import re
import secrets
import sqlite3
from contextlib import asynccontextmanager, contextmanager
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

import psycopg
from psycopg.rows import dict_row
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Request, Response
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, field_validator

PROJECT_ROOT = Path(__file__).resolve().parents[1]
load_dotenv(PROJECT_ROOT / ".env")
SEED = json.loads((Path(__file__).parent / "seed.json").read_text(encoding="utf-8"))
SESSION_COOKIE = "barakah_session"
CSRF_COOKIE = "barakah_csrf"
SESSION_TTL = timedelta(hours=12)
INQUIRY_TRANSITIONS = {
    "unread": {"read"},
    "read": {"processing", "solved"},
    "processing": {"solved"},
    "solved": set(),
}
ORDER_TRANSITIONS = {
    "pending": {"confirmed", "cancelled"},
    "confirmed": {"processing", "delivered", "cancelled"},
    "processing": {"delivered", "cancelled"},
    "delivered": set(),
    "cancelled": set(),
}


class LoginPayload(BaseModel):
    username: str = Field(min_length=1, max_length=128)
    password: str = Field(min_length=1, max_length=1024)


class ProductPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=200)
    en: str = Field(min_length=1, max_length=200)
    cat: str = Field(min_length=1, max_length=100)
    price: float | None = Field(default=None, ge=0, le=1_000_000_000)
    unit: str = Field(min_length=1, max_length=40)
    stock: int = Field(ge=0, le=1_000_000_000)
    image: str = Field(default="", max_length=8_000_000)

    @field_validator("price")
    @classmethod
    def price_is_finite(cls, value: float | None) -> float | None:
        if value is not None and not math.isfinite(value):
            raise ValueError("Price must be finite.")
        return value

    @field_validator("image")
    @classmethod
    def supported_image_source(cls, value: str) -> str:
        if value and not image_source_is_valid(value):
            raise ValueError("Product images must use HTTPS or a supported image upload.")
        return value


class CouponPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    code: str = Field(min_length=2, max_length=40, pattern=r"^[A-Z0-9_-]+$")
    type: str
    value: float = Field(gt=0, le=1_000_000_000)
    active: bool

    @field_validator("type")
    @classmethod
    def supported_type(cls, value: str) -> str:
        if value not in {"percent", "fixed"}:
            raise ValueError("Coupon type must be percent or fixed.")
        return value

    @field_validator("value")
    @classmethod
    def valid_percent(cls, value: float, info: Any) -> float:
        if not math.isfinite(value):
            raise ValueError("Coupon value must be finite.")
        if info.data.get("type") == "percent" and value > 100:
            raise ValueError("Percentage coupons cannot exceed 100.")
        return value


class StatusPayload(BaseModel):
    status: str = Field(min_length=1, max_length=40)


class PaymentLinksPayload(BaseModel):
    bkash: str = Field(default="", max_length=2048)
    nagad: str = Field(default="", max_length=2048)
    rocket: str = Field(default="", max_length=2048)


def json_dump(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False)


def json_load(value: str) -> Any:
    return json.loads(value)


def normalize_phone(value: str) -> str:
    digits = "".join(str("০১২৩৪৫৬৭৮৯".index(char)) if char in "০১২৩৪৫৬৭৮৯" else char for char in value)
    digits = re.sub(r"\D", "", digits)
    if digits.startswith("88") and len(digits) == 13:
        digits = digits[2:]
    return digits


def phone_is_valid(value: str) -> bool:
    return re.fullmatch(r"01[3-9]\d{8}", normalize_phone(value)) is not None


def image_source_is_valid(value: str) -> bool:
    if not isinstance(value, str) or len(value) > 8_000_000:
        return False
    if re.match(r"^data:image/[a-z0-9.+-]+;base64,", value, re.I):
        return True
    try:
        parsed = urlsplit(value)
        return parsed.scheme == "https" and bool(parsed.hostname)
    except ValueError:
        return False


class PostgresConnection:
    def __init__(self, connection: psycopg.Connection) -> None:
        self.connection = connection

    def execute(self, query: str, parameters: tuple[Any, ...] = ()):
        return self.connection.execute(query.replace("?", "%s"), parameters)

    def executescript(self, script: str) -> None:
        for statement in script.split(";"):
            if statement.strip():
                self.execute(statement)

    def commit(self) -> None:
        self.connection.commit()

    def rollback(self) -> None:
        self.connection.rollback()

    def close(self) -> None:
        self.connection.close()


def make_app(
    *,
    database_path: str | Path | None = None,
    database_url: str | None = None,
    admin_username: str | None = None,
    admin_password: str | None = None,
    secret_key: str | None = None,
    cookie_secure: bool | None = None,
) -> FastAPI:
    username = admin_username if admin_username is not None else os.getenv("BARAKAH_ADMIN_USERNAME", "")
    password = admin_password if admin_password is not None else os.getenv("BARAKAH_ADMIN_PASSWORD", "")
    signing_key = secret_key if secret_key is not None else os.getenv("BARAKAH_SECRET_KEY", "")
    if (
        not username
        or not password
        or password.startswith("replace-with-")
        or len(signing_key) < 32
        or signing_key.startswith("replace-with-")
    ):
        raise RuntimeError(
            "Set BARAKAH_ADMIN_USERNAME, BARAKAH_ADMIN_PASSWORD, and a "
            "BARAKAH_SECRET_KEY with at least 32 characters before starting."
        )
    configured_database_url = database_url or os.getenv("BARAKAH_DATABASE_URL", "").strip()
    use_postgres = bool(configured_database_url and database_path is None)
    if configured_database_url and not configured_database_url.startswith(("postgres://", "postgresql://")):
        raise RuntimeError("BARAKAH_DATABASE_URL must be a PostgreSQL connection URL.")
    if "YOUR_DATABASE_PASSWORD" in configured_database_url or "YOUR_PROJECT_REF" in configured_database_url:
        raise RuntimeError("Replace the Supabase placeholders in BARAKAH_DATABASE_URL with your project connection details.")
    db_path: Path | None = None
    if not use_postgres:
        db_path = Path(database_path or os.getenv("BARAKAH_DATABASE_PATH", "backend/barakah.sqlite3"))
        if not db_path.is_absolute():
            db_path = PROJECT_ROOT / db_path
        db_path.parent.mkdir(parents=True, exist_ok=True)
    secure_cookie = (
        cookie_secure
        if cookie_secure is not None
        else os.getenv("BARAKAH_COOKIE_SECURE", "false").strip().lower() == "true"
    )

    def connect():
        if use_postgres:
            connection = psycopg.connect(
                configured_database_url,
                row_factory=dict_row,
                connect_timeout=10,
            )
            return PostgresConnection(connection)
        connection = sqlite3.connect(db_path, timeout=10)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        connection.execute("PRAGMA busy_timeout = 10000")
        return connection

    @contextmanager
    def read_connection():
        connection = connect()
        try:
            yield connection
        finally:
            connection.close()

    def digest(value: str) -> str:
        return hmac.new(signing_key.encode(), value.encode(), hashlib.sha256).hexdigest()

    @contextmanager
    def transaction(immediate: bool = False):
        connection = connect()
        try:
            if not use_postgres:
                connection.execute("BEGIN IMMEDIATE" if immediate else "BEGIN")
            yield connection
            connection.commit()
        except Exception:
            connection.rollback()
            raise
        finally:
            connection.close()

    def initialize_database() -> None:
        connection = connect()
        try:
            if use_postgres:
                connection.executescript(
                    """
                CREATE TABLE IF NOT EXISTS products (
                    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                    payload TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS orders (
                    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                    payload TEXT NOT NULL,
                    customer_token_hash TEXT
                );
                CREATE TABLE IF NOT EXISTS coupons (
                    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                    payload TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    payload TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    token_hash TEXT PRIMARY KEY,
                    csrf_hash TEXT NOT NULL,
                    expires_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS login_attempts (
                    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                    client_key TEXT NOT NULL,
                    attempted_at TEXT NOT NULL
                )
                """
                )
            else:
                connection.executescript(
                    """
                CREATE TABLE IF NOT EXISTS products (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    payload TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS orders (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    payload TEXT NOT NULL,
                    customer_token_hash TEXT
                );
                CREATE TABLE IF NOT EXISTS coupons (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    payload TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    payload TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    token_hash TEXT PRIMARY KEY,
                    csrf_hash TEXT NOT NULL,
                    expires_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS login_attempts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    client_key TEXT NOT NULL,
                    attempted_at TEXT NOT NULL
                );
                """
                )
                connection.execute("BEGIN IMMEDIATE")
            seed_marker = connection.execute(
                "SELECT 1 FROM settings WHERE key = 'seed_complete'"
            ).fetchone()
            if seed_marker is None:
                if connection.execute("SELECT COUNT(*) AS count FROM products").fetchone()["count"] == 0:
                    for product in SEED["products"]:
                        product = dict(product)
                        product_id = int(product.pop("id"))
                        connection.execute(
                            "INSERT INTO products(id, payload) VALUES (?, ?)",
                            (product_id, json_dump(product)),
                        )
                if connection.execute("SELECT COUNT(*) AS count FROM coupons").fetchone()["count"] == 0:
                    for coupon in SEED["coupons"]:
                        coupon = dict(coupon)
                        coupon_id = int(coupon.pop("id", 0)) or None
                        if coupon_id is None:
                            connection.execute(
                                "INSERT INTO coupons(payload) VALUES (?)",
                                (json_dump(coupon),),
                            )
                        else:
                            connection.execute(
                                "INSERT INTO coupons(id, payload) VALUES (?, ?)",
                                (coupon_id, json_dump(coupon)),
                            )
                connection.execute(
                    "INSERT INTO settings(key, payload) VALUES ('seed_complete', 'true')"
                )
                if use_postgres:
                    for table in ("products", "coupons"):
                        connection.execute(
                            f"SELECT setval(pg_get_serial_sequence('{table}', 'id'), "
                            f"COALESCE(MAX(id), 1), MAX(id) IS NOT NULL) FROM {table}"
                        )
            settings = {
                "site_content": SEED["siteContent"],
                "payment_links": SEED["paymentLinks"],
            }
            for key, value in settings.items():
                connection.execute(
                    "INSERT INTO settings(key, payload) VALUES (?, ?) ON CONFLICT(key) DO NOTHING",
                    (key, json_dump(value)),
                )
            connection.commit()
        except Exception:
            connection.rollback()
            raise
        finally:
            connection.close()

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        initialize_database()
        yield

    app = FastAPI(title="Barakah Agro API", version="1.0.0", lifespan=lifespan)
    app.state.db_path = db_path
    app.state.database_url_configured = use_postgres
    app.state.cookie_secure = secure_cookie

    @app.middleware("http")
    async def security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Cache-Control"] = "no-store" if request.url.path.startswith("/api/") else "no-cache"
        return response

    def setting(connection, key: str) -> Any:
        row = connection.execute("SELECT payload FROM settings WHERE key = ?", (key,)).fetchone()
        if row is None:
            raise HTTPException(status_code=500, detail=f"Missing application setting: {key}")
        return json_load(row["payload"])

    def save_setting(connection, key: str, value: Any) -> None:
        connection.execute(
            "INSERT INTO settings(key, payload) VALUES (?, ?) "
            "ON CONFLICT(key) DO UPDATE SET payload = excluded.payload",
            (key, json_dump(value)),
        )

    def product_rows(connection) -> list[dict[str, Any]]:
        return [
            {"id": row["id"], **json_load(row["payload"])}
            for row in connection.execute("SELECT id, payload FROM products ORDER BY id")
        ]

    def coupon_rows(connection) -> list[dict[str, Any]]:
        return [
            {"id": row["id"], **json_load(row["payload"])}
            for row in connection.execute("SELECT id, payload FROM coupons ORDER BY id")
        ]

    def admin_session(request: Request) -> Any:
        token = request.cookies.get(SESSION_COOKIE, "")
        if not token:
            raise HTTPException(status_code=401, detail="Admin sign-in is required.")
        token_hash = digest(token)
        with read_connection() as connection:
            row = connection.execute(
                "SELECT token_hash, csrf_hash, expires_at FROM sessions WHERE token_hash = ?",
                (token_hash,),
            ).fetchone()
        if row is None or datetime.fromisoformat(row["expires_at"]) <= datetime.now(timezone.utc):
            raise HTTPException(status_code=401, detail="Admin session has expired.")
        return row

    def admin_write(request: Request) -> Any:
        session = admin_session(request)
        csrf = request.cookies.get(CSRF_COOKIE, "")
        header = request.headers.get("x-csrf-token", "")
        if not csrf or not header or not hmac.compare_digest(csrf, header):
            raise HTTPException(status_code=403, detail="The CSRF token is missing or invalid.")
        if not hmac.compare_digest(digest(csrf), session["csrf_hash"]):
            raise HTTPException(status_code=403, detail="The CSRF token is invalid.")
        return session

    def require_csrf(request: Request, _: Any = Depends(admin_write)) -> None:
        if request.headers.get("origin") and request.headers["origin"] != str(request.base_url).rstrip("/"):
            raise HTTPException(status_code=403, detail="Cross-origin admin requests are not allowed.")

    def product_payload(payload: ProductPayload) -> dict[str, Any]:
        return payload.model_dump()

    def coupon_payload(payload: CouponPayload) -> dict[str, Any]:
        data = payload.model_dump()
        data["code"] = data["code"].upper()
        return data

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.post("/api/auth/login")
    def login(payload: LoginPayload, request: Request, response: Response) -> dict[str, str]:
        client_key = digest(request.client.host if request.client else "unknown")
        now = datetime.now(timezone.utc)
        cutoff = (now - timedelta(minutes=15)).isoformat()
        too_many_attempts = False
        username_valid = hmac.compare_digest(payload.username, username)
        password_valid = hmac.compare_digest(payload.password, password)
        credentials_valid = username_valid & password_valid
        with transaction(immediate=True) as connection:
            connection.execute("DELETE FROM login_attempts WHERE attempted_at <= ?", (cutoff,))
            attempt_count = connection.execute(
                "SELECT COUNT(*) AS count FROM login_attempts WHERE client_key = ? AND attempted_at > ?",
                (client_key, cutoff),
            ).fetchone()["count"]
            too_many_attempts = attempt_count >= 5
            if not too_many_attempts and not credentials_valid:
                connection.execute(
                    "INSERT INTO login_attempts(client_key, attempted_at) VALUES (?, ?)",
                    (client_key, now.isoformat()),
                )
        if too_many_attempts:
            raise HTTPException(status_code=429, detail="Too many sign-in attempts. Try again in 15 minutes.")
        if not credentials_valid:
            raise HTTPException(status_code=401, detail="Username or password is incorrect.")
        token = secrets.token_urlsafe(32)
        csrf = secrets.token_urlsafe(32)
        expires = now + SESSION_TTL
        with transaction(immediate=True) as connection:
            connection.execute("DELETE FROM sessions WHERE expires_at <= ?", (now.isoformat(),))
            connection.execute("DELETE FROM login_attempts WHERE client_key = ?", (client_key,))
            connection.execute(
                "INSERT INTO sessions(token_hash, csrf_hash, expires_at) VALUES (?, ?, ?)",
                (
                    digest(token),
                    digest(csrf),
                    expires.isoformat(),
                ),
            )
        response.set_cookie(
            SESSION_COOKIE,
            token,
            max_age=int(SESSION_TTL.total_seconds()),
            httponly=True,
            secure=secure_cookie,
            samesite="lax",
            path="/",
        )
        response.set_cookie(
            CSRF_COOKIE,
            csrf,
            max_age=int(SESSION_TTL.total_seconds()),
            httponly=False,
            secure=secure_cookie,
            samesite="strict",
            path="/",
        )
        return {"authenticated": "true"}

    @app.get("/api/auth/session")
    def check_session(request: Request) -> dict[str, bool]:
        try:
            admin_session(request)
        except HTTPException as error:
            if error.status_code == 401:
                return {"authenticated": False}
            raise
        return {"authenticated": True}

    @app.post("/api/auth/logout", status_code=204)
    def logout(response: Response, request: Request, _: None = Depends(require_csrf)) -> Response:
        token = request.cookies.get(SESSION_COOKIE, "")
        if token:
            with transaction(immediate=True) as connection:
                connection.execute(
                    "DELETE FROM sessions WHERE token_hash = ?",
                    (digest(token),),
                )
        response.delete_cookie(SESSION_COOKIE, path="/", secure=secure_cookie, httponly=True, samesite="lax")
        response.delete_cookie(CSRF_COOKIE, path="/", secure=secure_cookie, httponly=False, samesite="strict")
        return response

    @app.get("/api/public/bootstrap")
    def public_bootstrap() -> dict[str, Any]:
        with read_connection() as connection:
            return {
                "products": product_rows(connection),
                "siteContent": setting(connection, "site_content"),
                "coupons": [coupon for coupon in coupon_rows(connection) if coupon.get("active")],
                "paymentLinks": setting(connection, "payment_links"),
            }

    @app.get("/api/admin/bootstrap")
    def admin_bootstrap(_: Any = Depends(admin_session)) -> dict[str, Any]:
        with read_connection() as connection:
            return {
                "products": product_rows(connection),
                "orders": [
                    {"id": row["id"], **json_load(row["payload"])}
                    for row in connection.execute("SELECT id, payload FROM orders ORDER BY id DESC")
                ],
                "coupons": coupon_rows(connection),
                "siteContent": setting(connection, "site_content"),
                "paymentLinks": setting(connection, "payment_links"),
            }

    @app.get("/api/admin/products")
    def list_products(_: Any = Depends(admin_session)) -> list[dict[str, Any]]:
        with read_connection() as connection:
            return product_rows(connection)

    @app.post("/api/admin/products", status_code=201)
    def create_product(payload: ProductPayload, _: None = Depends(require_csrf)) -> dict[str, Any]:
        with transaction(immediate=True) as connection:
            cursor = connection.execute(
                "INSERT INTO products(payload) VALUES (?) RETURNING id",
                (json_dump(product_payload(payload)),),
            )
            product_id = cursor.fetchone()["id"]
        return {"id": product_id, **product_payload(payload)}

    @app.put("/api/admin/products/{product_id}")
    def update_product(product_id: int, payload: ProductPayload, _: None = Depends(require_csrf)) -> dict[str, Any]:
        with transaction(immediate=True) as connection:
            cursor = connection.execute(
                "UPDATE products SET payload = ? WHERE id = ?",
                (json_dump(product_payload(payload)), product_id),
            )
            if cursor.rowcount == 0:
                raise HTTPException(status_code=404, detail="Product was not found.")
        return {"id": product_id, **product_payload(payload)}

    @app.delete("/api/admin/products/{product_id}", status_code=204)
    def delete_product(product_id: int, _: None = Depends(require_csrf)) -> Response:
        with transaction(immediate=True) as connection:
            cursor = connection.execute("DELETE FROM products WHERE id = ?", (product_id,))
            if cursor.rowcount == 0:
                raise HTTPException(status_code=404, detail="Product was not found.")
        return Response(status_code=204)

    @app.post("/api/orders", status_code=201)
    def create_order(payload: dict[str, Any]) -> dict[str, Any]:
        customer = str(payload.get("customer", "")).strip()
        phone = str(payload.get("phone", "")).strip()
        if len(customer) < 2 or len(customer) > 160 or not phone_is_valid(phone):
            raise HTTPException(status_code=422, detail="Enter a valid customer name and Bangladesh phone number.")
        order = dict(payload)
        order["customer"] = customer
        order["phone"] = phone
        order["id"] = None
        order["date"] = date.today().isoformat()
        order["status"] = "pending"
        customer_token = secrets.token_urlsafe(32)
        token_hash = hashlib.sha256(customer_token.encode()).hexdigest()

        with transaction(immediate=True) as connection:
            if payload.get("kind") == "inquiry":
                order["kind"] = "inquiry"
                order["inquiryStatus"] = "unread"
                order["address"] = ""
                order["amount"] = None
                order["paymentMethod"] = ""
                order["message"] = str(payload.get("message", "")).strip()[:5000]
                order["items"] = str(payload.get("items", "")).strip()[:1000]
            else:
                lines = payload.get("orderLines")
                if not isinstance(lines, list) or not lines or len(lines) > 100:
                    raise HTTPException(status_code=422, detail="An order must contain at least one product.")
                products = {item["id"]: item for item in product_rows(connection)}
                clean_lines = []
                subtotal = 0.0
                unpriced = False
                for line in lines:
                    if not isinstance(line, dict):
                        raise HTTPException(status_code=422, detail="Order items are invalid.")
                    product_id = line.get("productId")
                    quantity = line.get("quantity")
                    if not isinstance(product_id, int) or product_id not in products:
                        raise HTTPException(status_code=422, detail="An ordered product is no longer available.")
                    if not isinstance(quantity, int) or not 1 <= quantity <= 9999:
                        raise HTTPException(status_code=422, detail="Product quantities must be between 1 and 9999.")
                    product = products[product_id]
                    unit_price = product.get("price")
                    if unit_price is None:
                        unpriced = True
                        line_total = None
                    else:
                        unit_price = float(unit_price)
                        line_total = round(unit_price * quantity, 2)
                        subtotal += line_total
                    clean_lines.append(
                        {
                            "productId": product_id,
                            "name": product["en"],
                            "nameBn": product["name"],
                            "nameEn": product["en"],
                            "quantity": quantity,
                            "unit": product["unit"],
                            "unitPrice": unit_price,
                            "lineTotal": line_total,
                        }
                    )
                district = str(payload.get("district", "")).strip()
                if len(str(payload.get("address", "")).strip()) < 5:
                    raise HTTPException(status_code=422, detail="A complete delivery address is required.")
                delivery_charge = 100 if district == "Mymensingh" else 150
                coupon_code = str(payload.get("couponCode", "")).strip().upper()
                discount = 0.0
                if coupon_code:
                    coupon = next(
                        (
                            item
                            for item in coupon_rows(connection)
                            if str(item.get("code", "")).upper() == coupon_code
                        ),
                        None,
                    )
                    if coupon is None:
                        raise HTTPException(status_code=422, detail="The coupon is invalid or inactive.")
                    if not coupon.get("active") or unpriced:
                        raise HTTPException(status_code=422, detail="The coupon is invalid for this order.")
                    discount = (
                        subtotal * float(coupon["value"]) / 100
                        if coupon["type"] == "percent"
                        else float(coupon["value"])
                    )
                    discount = min(round(discount, 2), round(subtotal, 2))
                total = None if unpriced else round(subtotal + delivery_charge - discount, 2)
                payment_method = str(payload.get("paymentMethod", "cod"))
                payment_due = None
                payment_plan = payload.get("paymentPlanPercent")
                if payment_method not in {"cod", "mobile"}:
                    raise HTTPException(status_code=422, detail="Choose a supported payment method.")
                if payment_method == "mobile":
                    if unpriced or payment_plan not in {25, 50, 100}:
                        raise HTTPException(status_code=422, detail="Mobile payment requires a confirmed total and valid payment plan.")
                    provider = str(payload.get("paymentProvider", ""))
                    if provider not in {"bKash", "Nagad", "Rocket"}:
                        raise HTTPException(status_code=422, detail="Choose a supported mobile payment provider.")
                    payment_due = round(total * payment_plan / 100, 2)
                order.update(
                    {
                        "kind": "order",
                        "orderLines": clean_lines,
                        "items": ", ".join(
                            f'{line["name"]} × {line["quantity"]} {line["unit"]}' for line in clean_lines
                        ),
                        "subtotal": None if unpriced else round(subtotal, 2),
                        "deliveryCharge": delivery_charge,
                        "deliveryZone": "inside" if district == "Mymensingh" else "outside",
                        "discount": discount,
                        "couponCode": coupon_code,
                        "amount": total,
                        "paymentMethod": payment_method,
                        "paymentDueNow": payment_due,
                        "paymentPlanPercent": payment_plan if payment_method == "mobile" else None,
                        "balanceDue": round(total - payment_due, 2) if payment_due is not None else None,
                        "transactionId": str(payload.get("transactionId", "")).strip()[:200],
                    }
                )
            cursor = connection.execute(
                "INSERT INTO orders(payload, customer_token_hash) VALUES (?, ?) RETURNING id",
                (json_dump(order), token_hash),
            )
            order_id = cursor.fetchone()["id"]
            order["id"] = order_id
            connection.execute("UPDATE orders SET payload = ? WHERE id = ?", (json_dump(order), order_id))
        order["customerToken"] = customer_token
        return order

    @app.get("/api/orders/{order_id}")
    def get_customer_order(
        order_id: int,
        x_order_token: str = Header(default="", alias="X-Order-Token"),
    ) -> dict[str, Any]:
        if not x_order_token:
            raise HTTPException(status_code=401, detail="Order tracking token is required.")
        with read_connection() as connection:
            row = connection.execute(
                "SELECT payload FROM orders WHERE id = ? AND customer_token_hash = ?",
                (order_id, hashlib.sha256(x_order_token.encode()).hexdigest()),
            ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Order was not found.")
        return json_load(row["payload"])

    @app.get("/api/admin/orders")
    def list_orders(_: Any = Depends(admin_session)) -> list[dict[str, Any]]:
        with read_connection() as connection:
            return [
                {"id": row["id"], **json_load(row["payload"])}
                for row in connection.execute("SELECT id, payload FROM orders ORDER BY id DESC")
            ]

    @app.patch("/api/admin/orders/{order_id}/status")
    def update_order_status(
        order_id: int,
        payload: StatusPayload,
        _: None = Depends(require_csrf),
    ) -> dict[str, Any]:
        with transaction(immediate=True) as connection:
            row = connection.execute("SELECT payload FROM orders WHERE id = ?", (order_id,)).fetchone()
            if row is None:
                raise HTTPException(status_code=404, detail="Order was not found.")
            order = json_load(row["payload"])
            if order.get("kind") == "inquiry":
                raise HTTPException(status_code=409, detail="Use the inquiry status endpoint for customer messages.")
            current = order.get("status", "pending")
            if payload.status not in ORDER_TRANSITIONS.get(current, set()):
                raise HTTPException(status_code=409, detail=f"Order cannot move from {current} to {payload.status}.")
            order["status"] = payload.status
            connection.execute("UPDATE orders SET payload = ? WHERE id = ?", (json_dump(order), order_id))
        return {"id": order_id, **order}

    @app.patch("/api/admin/inquiries/{inquiry_id}/status")
    def update_inquiry_status(
        inquiry_id: int,
        payload: StatusPayload,
        _: None = Depends(require_csrf),
    ) -> dict[str, Any]:
        with transaction(immediate=True) as connection:
            row = connection.execute("SELECT payload FROM orders WHERE id = ?", (inquiry_id,)).fetchone()
            if row is None:
                raise HTTPException(status_code=404, detail="Inquiry was not found.")
            inquiry = json_load(row["payload"])
            if inquiry.get("kind") != "inquiry":
                raise HTTPException(status_code=409, detail="This record is not an inquiry.")
            current = inquiry.get("inquiryStatus", "unread")
            if payload.status not in INQUIRY_TRANSITIONS.get(current, set()):
                raise HTTPException(status_code=409, detail=f"Inquiry cannot move from {current} to {payload.status}.")
            inquiry["inquiryStatus"] = payload.status
            connection.execute("UPDATE orders SET payload = ? WHERE id = ?", (json_dump(inquiry), inquiry_id))
        return {"id": inquiry_id, **inquiry}

    @app.get("/api/admin/coupons")
    def list_coupons(_: Any = Depends(admin_session)) -> list[dict[str, Any]]:
        with read_connection() as connection:
            return coupon_rows(connection)

    @app.post("/api/admin/coupons", status_code=201)
    def create_coupon(payload: CouponPayload, _: None = Depends(require_csrf)) -> dict[str, Any]:
        with transaction(immediate=True) as connection:
            duplicate = any(
                str(coupon.get("code", "")).upper() == payload.code.upper()
                for coupon in coupon_rows(connection)
            )
            if duplicate:
                raise HTTPException(status_code=409, detail="That coupon code already exists.")
            cursor = connection.execute(
                "INSERT INTO coupons(payload) VALUES (?) RETURNING id",
                (json_dump(coupon_payload(payload)),),
            )
            coupon_id = cursor.fetchone()["id"]
        return {"id": coupon_id, **coupon_payload(payload)}

    @app.put("/api/admin/coupons/{coupon_id}")
    def update_coupon(coupon_id: int, payload: CouponPayload, _: None = Depends(require_csrf)) -> dict[str, Any]:
        with transaction(immediate=True) as connection:
            duplicate = any(
                coupon["id"] != coupon_id
                and str(coupon.get("code", "")).upper() == payload.code.upper()
                for coupon in coupon_rows(connection)
            )
            if duplicate:
                raise HTTPException(status_code=409, detail="That coupon code already exists.")
            cursor = connection.execute(
                "UPDATE coupons SET payload = ? WHERE id = ?",
                (json_dump(coupon_payload(payload)), coupon_id),
            )
            if cursor.rowcount == 0:
                raise HTTPException(status_code=404, detail="Coupon was not found.")
        return {"id": coupon_id, **coupon_payload(payload)}

    @app.delete("/api/admin/coupons/{coupon_id}", status_code=204)
    def delete_coupon(coupon_id: int, _: None = Depends(require_csrf)) -> Response:
        with transaction(immediate=True) as connection:
            cursor = connection.execute("DELETE FROM coupons WHERE id = ?", (coupon_id,))
            if cursor.rowcount == 0:
                raise HTTPException(status_code=404, detail="Coupon was not found.")
        return Response(status_code=204)

    @app.put("/api/admin/site-content")
    def save_site_content(
        content: dict[str, Any],
        _: None = Depends(require_csrf),
    ) -> dict[str, Any]:
        if (
            not isinstance(content.get("hero"), dict)
            or not isinstance(content["hero"].get("stats"), list)
            or not isinstance(content["hero"].get("banners"), dict)
            or not isinstance(content["hero"]["banners"].get("slides"), list)
            or not isinstance(content.get("services"), dict)
            or not isinstance(content["services"].get("items"), list)
            or not isinstance(content.get("story"), dict)
            or not isinstance(content["story"].get("points"), list)
            or not isinstance(content.get("gallery"), list)
        ):
            raise HTTPException(status_code=422, detail="Website content is incomplete or invalid.")
        with read_connection() as connection:
            available_product_ids = {product["id"] for product in product_rows(connection)}
        banners = list(content["hero"]["banners"]["slides"])
        side_banner = content["hero"]["banners"].get("side")
        if side_banner is not None:
            banners.append(side_banner)
        seen_ids: set[int] = set()
        for banner in banners:
            if not isinstance(banner, dict):
                raise HTTPException(status_code=422, detail="Hero banner data is invalid.")
            try:
                banner_id = int(banner.get("id"))
                product_id = int(banner.get("productId"))
            except (TypeError, ValueError):
                raise HTTPException(status_code=422, detail="Hero banners need an ID and linked product.") from None
            image = banner.get("image")
            if (
                banner_id < 1
                or banner_id in seen_ids
                or product_id not in available_product_ids
                or not image_source_is_valid(image)
            ):
                raise HTTPException(status_code=422, detail="Hero banners need unique IDs, images, and valid products.")
            seen_ids.add(banner_id)
        if any(not image_source_is_valid(item.get("image", "")) for item in content["gallery"]):
            raise HTTPException(status_code=422, detail="Gallery images must use HTTPS or a supported image upload.")
        branding = content.get("branding")
        if not isinstance(branding, dict) or (
            branding.get("logo") and not image_source_is_valid(branding["logo"])
        ):
            raise HTTPException(status_code=422, detail="Website branding data is invalid.")
        with transaction(immediate=True) as connection:
            save_setting(connection, "site_content", content)
        return content

    @app.get("/api/admin/payment-links")
    def get_payment_links(_: Any = Depends(admin_session)) -> dict[str, str]:
        with read_connection() as connection:
            return setting(connection, "payment_links")

    @app.put("/api/admin/payment-links")
    def save_payment_links(
        payload: PaymentLinksPayload,
        _: None = Depends(require_csrf),
    ) -> dict[str, str]:
        links = payload.model_dump()
        for destination in links.values():
            if destination:
                sample = re.sub(r"\{(?:amount|orderId|phone|plan)\}", "sample", destination)
                parsed = urlsplit(sample)
                if "{" in sample or "}" in sample or parsed.scheme != "https" or not parsed.hostname:
                    raise HTTPException(status_code=422, detail="Payment links must use HTTPS and supported placeholders.")
        with transaction(immediate=True) as connection:
            save_setting(connection, "payment_links", links)
        return links

    @app.put("/api/admin/gallery")
    def save_gallery(gallery: list[dict[str, Any]], _: None = Depends(require_csrf)) -> list[dict[str, Any]]:
        if any(not isinstance(item, dict) for item in gallery):
            raise HTTPException(status_code=422, detail="Gallery entries must be objects.")
        with transaction(immediate=True) as connection:
            content = setting(connection, "site_content")
            content["gallery"] = gallery
            save_setting(connection, "site_content", content)
        return gallery

    @app.get("/")
    def home() -> FileResponse:
        return FileResponse(PROJECT_ROOT / "barakah-agro-landing.html")

    @app.get("/barakah-agro-landing.html")
    def storefront_file() -> FileResponse:
        return FileResponse(PROJECT_ROOT / "barakah-agro-landing.html")

    @app.get("/barakah-agro-admin.html")
    def admin_file() -> FileResponse:
        return FileResponse(PROJECT_ROOT / "barakah-agro-admin.html")

    @app.get("/{file_name}")
    def public_logo(file_name: str) -> FileResponse:
        if file_name not in {
            "barakah-logo-original.png",
            "barakah-logo-profile-circle.png",
            "barakah-logo-profile.png",
            "barakah-logo-transparent.png",
        }:
            raise HTTPException(status_code=404, detail="File was not found.")
        return FileResponse(PROJECT_ROOT / file_name)

    app.mount("/frontend", StaticFiles(directory=PROJECT_ROOT / "frontend"), name="frontend-files")
    return app


app = make_app()
