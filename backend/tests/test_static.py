from fastapi.testclient import TestClient


def test_serves_the_home_page(client: TestClient) -> None:
    response = client.get("/")
    assert response.status_code == 200
    assert "home page" in response.text


def test_serves_the_login_page(client: TestClient) -> None:
    response = client.get("/login/")
    assert response.status_code == 200
    assert "login page" in response.text


def test_redirects_login_without_trailing_slash(client: TestClient) -> None:
    response = client.get("/login", follow_redirects=False)
    assert response.status_code in (301, 307)
    assert response.headers["location"].endswith("/login/")


def test_unknown_page_gets_the_frontend_404_page(client: TestClient) -> None:
    response = client.get("/no-such-page/")
    assert response.status_code == 404
    assert "not found page" in response.text
