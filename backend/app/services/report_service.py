"""Location Disaster Risk Report builder and PDF generator (ReportLab)."""

from io import BytesIO
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.schemas import ReportResponse


def build_report_pdf(report: ReportResponse) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=16 * mm,
        leftMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"TerraGuard Risk Report - {report.location_info.get('location_name', 'Location')}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "TGTitle",
        parent=styles["Heading1"],
        fontSize=18,
        textColor=colors.HexColor("#0B2545"),
        spaceAfter=6,
    )
    h2_style = ParagraphStyle(
        "TGH2",
        parent=styles["Heading2"],
        fontSize=12,
        textColor=colors.HexColor("#0E4D92"),
        spaceBefore=10,
        spaceAfter=4,
    )
    body_style = ParagraphStyle(
        "TGBody",
        parent=styles["BodyText"],
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor("#1E293B"),
    )
    warn_style = ParagraphStyle(
        "TGWarn",
        parent=styles["BodyText"],
        fontSize=8.5,
        leading=11.5,
        textColor=colors.HexColor("#991B1B"),
        backColor=colors.HexColor("#FEF2F2"),
        borderPadding=6,
    )

    story = []
    loc = report.location_info
    geo = report.geographical_characteristics
    wx = report.current_weather_conditions
    sat = report.satellite_derived_information
    ai = report.ai_risk_assessment

    story.append(Paragraph("TerraGuard — Location Disaster Risk Assessment Report", title_style))
    story.append(
        Paragraph(
            f"<b>Report ID:</b> {report.report_id} &nbsp;|&nbsp; <b>Generated (UTC):</b> {report.generated_at_utc[:19]}Z",
            body_style,
        )
    )
    story.append(Spacer(1, 6))
    story.append(Paragraph(f"<b>IMPORTANT NOTICE:</b> {report.data_provenance_and_disclaimer}", warn_style))

    # 1. Location Info
    story.append(Paragraph("1. Location Information", h2_style))
    loc_table = Table(
        [
            ["Location Name", str(loc.get("location_name", "")), "Region / Country", f"{loc.get('region', '')}, {loc.get('country', '')}"],
            ["Latitude", f"{loc.get('latitude', 0):.4f}", "Longitude", f"{loc.get('longitude', 0):.4f}"],
            ["Overall AI Risk", f"{ai.overall_risk_category} ({ai.overall_risk_score:.1f}/100)", "Data Mode", str(ai.data_mode)],
        ],
        colWidths=[34 * mm, 56 * mm, 34 * mm, 54 * mm],
    )
    loc_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#EFF6FF")),
                ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#EFF6FF")),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(loc_table)

    # 2. Geographical Characteristics
    story.append(Paragraph("2. Geographical & Satellite-Derived Characteristics", h2_style))
    story.append(
        Paragraph(
            f"Elevation: <b>{geo.get('elevation_m')} m</b> ({geo.get('elevation_source')}) | "
            f"Slope: <b>{geo.get('slope_deg')} deg</b> | River Proximity: <b>{geo.get('river_proximity_km')} km</b><br/>"
            f"Terrain Type: {geo.get('terrain_type')} | Land Cover: {geo.get('land_cover')}<br/>"
            f"Drainage Index: {sat.get('drainage_density_index')} | NDVI: {sat.get('vegetation_ndvi')} | "
            f"Cadence Note: {sat.get('observation_cadence_note')}",
            body_style,
        )
    )

    # 3. Current Weather & Forecast
    story.append(Paragraph("3. Current Weather & 7-Day Rainfall Outlook", h2_style))
    story.append(
        Paragraph(
            f"Condition: <b>{wx.get('weather_condition')}</b> | Temp: {wx.get('temperature_c')} C | "
            f"Humidity: {wx.get('humidity_pct')}% | Wind: {wx.get('wind_speed_kmh')} km/h | Pressure: {wx.get('pressure_hpa')} hPa<br/>"
            f"Rainfall (1h / 24h / 72h Forecast): <b>{wx.get('rainfall_1h_mm')} mm / {wx.get('rainfall_24h_mm')} mm / {wx.get('rainfall_72h_forecast_mm')} mm</b><br/>"
            f"Weather Source: {wx.get('source')} (Updated: {wx.get('last_updated_utc', '')[:19]}Z)",
            body_style,
        )
    )
    fc_rows = [["Date", "Condition", "Min/Max (C)", "Rain (mm)", "Max Wind (km/h)"]]
    for d in report.upcoming_weather_forecasts[:7]:
        fc_rows.append([d.date, d.condition[:28], f"{d.temp_min_c}/{d.temp_max_c}", f"{d.precipitation_mm}", f"{d.wind_speed_max_kmh}"])
    fc_table = Table(fc_rows, colWidths=[28 * mm, 64 * mm, 28 * mm, 26 * mm, 32 * mm])
    fc_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0B2545")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("PADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    story.append(Spacer(1, 4))
    story.append(fc_table)

    # 4. Historical Disasters
    story.append(Paragraph("4. Historical Disaster Records (Within Search Radius)", h2_style))
    if report.historical_disaster_records:
        for rec in report.historical_disaster_records[:6]:
            story.append(
                Paragraph(
                    f"• <b>{rec.event_date} — {rec.event_title}</b> ({rec.severity}, {rec.disaster_type.replace('_', ' ')}, "
                    f"{rec.distance_km if rec.distance_km is not None else 0:.1f} km away) — Source: {rec.data_source}<br/>"
                    f"&nbsp;&nbsp;{rec.damage_record}",
                    body_style,
                )
            )
    else:
        story.append(Paragraph("No curated disaster records found within the configured search radius.", body_style))

    # 5. AI Risk Assessment & Explainability
    story.append(Paragraph("5. Explainable AI Risk Assessment (Preliminary Model)", h2_style))
    for pred in ai.predictions:
        story.append(
            Paragraph(
                f"<b>{pred.display_name}: {pred.risk_category} ({pred.risk_score:.1f}/100, Prob {pred.calibrated_probability:.2f})</b> "
                f"[{pred.model_algorithm}, CV ROC-AUC {pred.model_cv_roc_auc:.3f}]<br/>{pred.explanation}",
                body_style,
            )
        )
        story.append(Spacer(1, 3))

    story.append(Paragraph("6. Primary Contributing Factors", h2_style))
    factor_rows = [["Factor", "Observed Value", "Model Weight", "Effect"]]
    for f in report.main_contributing_factors[:6]:
        factor_rows.append([f.label, f.value_display, f"{f.contribution_pct:.1f}%", f.direction.replace("_", " ").title()])
    f_table = Table(factor_rows, colWidths=[56 * mm, 42 * mm, 32 * mm, 48 * mm])
    f_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0E4D92")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("PADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    story.append(f_table)

    # 7. Safety Recommendations
    story.append(Paragraph("7. Recommended Safety Precautions", h2_style))
    for idx, rec in enumerate(report.safety_recommendations, start=1):
        story.append(Paragraph(f"{idx}. {rec}", body_style))

    doc.build(story)
    return buffer.getvalue()
