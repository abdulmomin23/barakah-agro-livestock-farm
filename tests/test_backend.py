from __future__ import annotations

from collections.abc import Iterator
import os

import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("BARAKAH_ADMIN_USERNAME", "farm-admin")
os.environ.setdefault("BARAKAH_ADMIN_PASSWORD", "test-password")
os.environ.setdefault("BARAKAH_SECRET_KEY", "test-signing-key-that-is-at-least-32-characters")

from backend.main import make_app


@pytest.fixture
def client(tmp_path) -> Iterator[TestClient]:
    app = make_app(
        database_path=tmp_path / "barakah.sqlite3",
        admin_username="farm-admin",
        admin_password="test-password",
        secret_key="test-signing-key-that-is-at-least-32-characters",
    )
    with TestClient(app) as test_client:
        yield test_client


def admin_login(client: TestClient) -> dict[str, str]:
    response = client.post(
        "/api/auth/login",
        json={"username": "farm-admin", "password": "test-password"},
    )
    assert response.status_code == 200
    return {"X-CSRF-Token": client.cookies["barakah_csrf"]}


def test_postgres_url_selects_supabase_database() -> None:
    app = make_app(
        database_url="postgresql://farm:test-password@localhost/barakah",
        admin_username="farm-admin",
        admin_password="test-password",
        secret_key="test-signing-key-that-is-at-least-32-characters",
    )

    assert app.state.database_url_configured is True


def test_non_postgres_database_url_is_rejected() -> None:
    with pytest.raises(RuntimeError, match="PostgreSQL connection URL"):
        make_app(
            database_url="https://example.com",
            admin_username="farm-admin",
            admin_password="test-password",
            secret_key="test-signing-key-that-is-at-least-32-characters",
        )


def test_supabase_placeholder_url_is_rejected() -> None:
    with pytest.raises(RuntimeError, match="Replace the Supabase placeholders"):
        make_app(
            database_url=(
                "postgresql://postgres:YOUR_DATABASE_PASSWORD"
                "@db.YOUR_PROJECT_REF.supabase.co:5432/postgres?sslmode=require"
            ),
            admin_username="farm-admin",
            admin_password="test-password",
            secret_key="test-signing-key-that-is-at-least-32-characters",
        )


def test_public_bootstrap_reads_seed_data(client: TestClient) -> None:
    response = client.get("/api/public/bootstrap")

    assert response.status_code == 200
    data = response.json()
    assert len(data["products"]) == 12
    assert data["siteContent"]["hero"]["banners"] == {"slides": [], "side": None}
    assert "orders" not in data
    assert client.get("/backend/main.py").status_code == 404


def test_admin_routes_require_authentication_and_csrf(client: TestClient) -> None:
    assert client.get("/api/admin/bootstrap").status_code == 401
    assert client.get("/api/auth/session").json() == {"authenticated": False}
    csrf = admin_login(client)

    no_csrf = client.post(
        "/api/admin/products",
        json={"name": "Test", "en": "Test", "cat": "Dairy", "price": 1, "unit": "pc", "stock": 1},
    )
    assert no_csrf.status_code == 403
    assert client.get("/api/admin/bootstrap").status_code == 200
    assert csrf["X-CSRF-Token"]
    content = client.get("/api/public/bootstrap").json()["siteContent"]
    saved_content = client.put("/api/admin/site-content", json=content, headers=csrf)
    assert saved_content.status_code == 200


def test_admin_product_and_coupon_changes_are_persisted(client: TestClient) -> None:
    csrf = admin_login(client)
    product = client.post(
        "/api/admin/products",
        json={"name": "পরীক্ষা", "en": "Test Product", "cat": "Dairy", "price": 25, "unit": "pc", "stock": 4},
        headers=csrf,
    )
    assert product.status_code == 201
    product_id = product.json()["id"]
    assert any(item["id"] == product_id for item in client.get("/api/public/bootstrap").json()["products"])

    updated = client.put(
        f"/api/admin/products/{product_id}",
        json={"name": "পরীক্ষা", "en": "Test Product", "cat": "Dairy", "price": 30, "unit": "pc", "stock": 4},
        headers=csrf,
    )
    assert updated.json()["price"] == 30

    coupon = client.post(
        "/api/admin/coupons",
        json={"code": "TEST25", "type": "percent", "value": 25, "active": True},
        headers=csrf,
    )
    assert coupon.status_code == 201
    assert client.get("/api/public/bootstrap").json()["coupons"][0]["code"] == "TEST25"

    assert client.delete(f"/api/admin/products/{product_id}", headers=csrf).status_code == 204
    assert client.delete(f"/api/admin/coupons/{coupon.json()['id']}", headers=csrf).status_code == 204


def test_empty_catalog_remains_empty_after_restart(tmp_path) -> None:
    database_path = tmp_path / "empty-catalog.sqlite3"
    settings = {
        "database_path": database_path,
        "admin_username": "farm-admin",
        "admin_password": "test-password",
        "secret_key": "test-signing-key-that-is-at-least-32-characters",
    }
    with TestClient(make_app(**settings)) as client:
        csrf = admin_login(client)
        for product in client.get("/api/admin/products").json():
            response = client.delete(f"/api/admin/products/{product['id']}", headers=csrf)
            assert response.status_code == 204
        assert client.get("/api/public/bootstrap").json()["products"] == []

    with TestClient(make_app(**settings)) as restarted_client:
        assert restarted_client.get("/api/public/bootstrap").json()["products"] == []


def test_order_uses_database_price_and_private_tracking_token(client: TestClient) -> None:
    response = client.post(
        "/api/orders",
        json={
            "customer": "Rahim Uddin",
            "phone": "01631471516",
            "address": "Somoniya Para, Haluaghat",
            "district": "Mymensingh",
            "orderLines": [{"productId": 1, "quantity": 2, "unitPrice": 1, "lineTotal": 2}],
            "amount": 1,
            "status": "delivered",
        },
    )

    assert response.status_code == 201
    order = response.json()
    assert order["amount"] == 270
    assert order["orderLines"][0]["unitPrice"] == 85
    assert order["status"] == "pending"
    assert order["customerToken"]
    assert client.get(f"/api/orders/{order['id']}").status_code == 401
    tracked = client.get(
        f"/api/orders/{order['id']}",
        headers={"X-Order-Token": order["customerToken"]},
    )
    assert tracked.status_code == 200
    assert tracked.json()["customer"] == "Rahim Uddin"


def test_admin_can_change_order_status_and_data_persists(tmp_path) -> None:
    database_path = tmp_path / "persistent.sqlite3"
    app = make_app(
        database_path=database_path,
        admin_username="farm-admin",
        admin_password="test-password",
        secret_key="test-signing-key-that-is-at-least-32-characters",
    )
    with TestClient(app) as client:
        csrf = admin_login(client)
        order = client.post(
            "/api/orders",
            json={
                "customer": "Rahim Uddin",
                "phone": "01631471516",
                "address": "Somoniya Para, Haluaghat",
                "district": "Mymensingh",
                "orderLines": [{"productId": 1, "quantity": 1}],
            },
        ).json()
        tracking_token = order["customerToken"]
        updated = client.patch(
            f"/api/admin/orders/{order['id']}/status",
            json={"status": "confirmed"},
            headers=csrf,
        )
        assert updated.status_code == 200
        assert updated.json()["status"] == "confirmed"
        delivered = client.patch(
            f"/api/admin/orders/{order['id']}/status",
            json={"status": "delivered"},
            headers=csrf,
        )
        assert delivered.status_code == 200
        invalid_transition = client.patch(
            f"/api/admin/orders/{order['id']}/status",
            json={"status": "confirmed"},
            headers=csrf,
        )
        assert invalid_transition.status_code == 409

    restarted_app = make_app(
        database_path=database_path,
        admin_username="farm-admin",
        admin_password="test-password",
        secret_key="rotated-signing-key-that-is-still-at-least-32-characters",
    )
    with TestClient(restarted_app) as restarted_client:
        admin_login(restarted_client)
        orders = restarted_client.get("/api/admin/orders").json()
        assert orders[0]["status"] == "delivered"
        tracked = restarted_client.get(
            f"/api/orders/{orders[0]['id']}",
            headers={"X-Order-Token": tracking_token},
        )
        assert tracked.status_code == 200


def test_invalid_customer_phone_is_rejected(client: TestClient) -> None:
    response = client.post(
        "/api/orders",
        json={"customer": "Rahim Uddin", "phone": "123", "kind": "inquiry"},
    )
    assert response.status_code == 422
    valid_inquiry = client.post(
        "/api/orders",
        json={"customer": "Rahim Uddin", "phone": "+88 01631471516", "kind": "inquiry"},
    )
    assert valid_inquiry.status_code == 201
    assert valid_inquiry.json()["inquiryStatus"] == "unread"


def test_admin_login_is_rate_limited(client: TestClient) -> None:
    for _ in range(5):
        response = client.post(
            "/api/auth/login",
            json={"username": "farm-admin", "password": "incorrect"},
        )
        assert response.status_code == 401

    limited = client.post(
        "/api/auth/login",
        json={"username": "farm-admin", "password": "test-password"},
    )
    assert limited.status_code == 429
