"""End-to-end API tests for TerraGuard backend."""

from fastapi.testclient import TestClient
from app.main import app


def test_health_and_seeded_endpoints():
    with TestClient(app) as client:
        r = client.get("/health")
        assert r.status_code == 200
        body = r.json()
        assert body["status"] == "healthy"
        assert body["ml_models_loaded"]["flood"] is True
        assert body["ml_models_loaded"]["landslide"] is True
        assert body["ml_models_loaded"]["heavy_rainfall"] is True
        assert body["ml_evaluation"]["flood"]["cv_roc_auc"] > 0.75

        hist = client.get("/history")
        assert hist.status_code == 200
        assert hist.json()["total_records"] >= 15

        alerts = client.get("/alerts")
        assert alerts.status_code == 200
        assert "NOT an official government" in alerts.json()["disclaimer"]
        for al in alerts.json()["alerts"]:
            assert al["is_official_government_alert"] is False


def test_prediction_explainability_and_pdf_report():
    with TestClient(app) as client:
        # Wayanad coordinates
        pred = client.post("/predict", json={"latitude": 11.5515, "longitude": 76.1328})
        assert pred.status_code == 200
        pdata = pred.json()
        assert pdata["overall_risk_category"] in ("Low", "Moderate", "High", "Critical")
        assert len(pdata["predictions"]) == 3
        for item in pdata["predictions"]:
            assert item["is_preliminary_demo_model"] is True
            assert len(item["contributing_factors"]) >= 3
            assert len(item["explanation"]) > 20
            assert len(item["recommended_precautions"]) >= 2

        pdf = client.get("/reports/pdf?lat=11.5515&lon=76.1328")
        assert pdf.status_code == 200
        assert pdf.headers["content-type"] == "application/pdf"
        assert pdf.content[:4] == b"%PDF"


def test_validation_rejects_bad_coordinates():
    with TestClient(app) as client:
        r = client.post("/predict", json={"latitude": 120.0, "longitude": 76.0})
        assert r.status_code == 422


def test_all_remaining_endpoints():
    with TestClient(app) as client:
        wx = client.get("/weather?lat=26.1445&lon=91.7362")
        assert wx.status_code == 200
        assert len(wx.json()["forecast_7d"]) == 7

        loc = client.get("/location?lat=26.1445&lon=91.7362")
        assert loc.status_code == 200
        assert loc.json()["is_monitored_station"] is True

        sat = client.get("/satellite?lat=26.1445&lon=91.7362")
        assert sat.status_code == 200
        assert len(sat.json()["imagery_comparison"]) == 2
        assert sat.json()["imagery_comparison"][0]["is_live_imagery"] is False

        rm = client.get("/risk-map")
        assert rm.status_code == 200
        assert rm.json()["total_zones"] >= 14

        rep = client.get("/reports?lat=26.1445&lon=91.7362")
        assert rep.status_code == 200
        assert "location_info" in rep.json()
        assert "ai_risk_assessment" in rep.json()
        assert len(rep.json()["safety_recommendations"]) >= 1

