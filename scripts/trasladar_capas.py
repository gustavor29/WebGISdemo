import math
import os
from qgis.core import (
    QgsProject, QgsFeature, QgsVectorLayer, QgsVectorFileWriter,
    QgsWkbTypes
)

# === CONFIGURACIÓN GENERAL ===
target_center = (51.505, -0.09)  # Londres (Leaflet default)
output_folder = r"C:\WEB_GIS\Demo_Publico"
output_gpkg = os.path.join(output_folder, "demo_trasladado.gpkg")

if not os.path.exists(output_folder):
    os.makedirs(output_folder)

def trasladar_capa(layer, target_center):
    """Traslada una capa vectorial al centro deseado, aplicando corrección longitudinal."""
    extent = layer.extent()
    source_center = (
        (extent.yMinimum() + extent.yMaximum()) / 2,  # Latitud media
        (extent.xMinimum() + extent.xMaximum()) / 2   # Longitud media
    )

    delta_lat = target_center[0] - source_center[0]
    delta_lon = target_center[1] - source_center[1]

    lat_mean_rad = math.radians(source_center[0])
    lon_scale_factor = math.cos(lat_mean_rad)

    print(f"→ Procesando capa: {layer.name()}")
    print(f"   Centro original: {source_center}")
    print(f"   Δlat = {delta_lat:.6f}, Δlon = {delta_lon:.6f}, factor_cos = {lon_scale_factor:.6f}")

    fields = layer.fields()
    geom_type = QgsWkbTypes.displayString(layer.wkbType())
    crs = layer.crs().authid()
    new_layer = QgsVectorLayer(f"{geom_type}?crs={crs}", f"{layer.name()}_trasladada", "memory")
    new_layer.startEditing()
    new_layer.dataProvider().addAttributes(fields)
    new_layer.updateFields()

    for feat in layer.getFeatures():
        new_feat = QgsFeature()
        new_feat.setFields(fields)
        new_feat.setAttributes(feat.attributes())
        geom = feat.geometry()
        geom.translate(delta_lon / lon_scale_factor, delta_lat)
        new_feat.setGeometry(geom)
        new_layer.addFeature(new_feat)

    new_layer.commitChanges()

    # === Guardar en GeoPackage ===
    transform_context = QgsProject.instance().transformContext()
    options = QgsVectorFileWriter.SaveVectorOptions()
    options.driverName = "GPKG"
    options.layerName = f"{layer.name()}_trasladada"
    options.actionOnExistingFile = QgsVectorFileWriter.CreateOrOverwriteLayer

    QgsVectorFileWriter.writeAsVectorFormatV3(
        new_layer,
        output_gpkg,
        transform_context,
        options
    )

    return new_layer


# === EJECUCIÓN PRINCIPAL ===
layers = QgsProject.instance().mapLayers().values()
trasladadas = []

for layer in layers:
    if isinstance(layer, QgsVectorLayer) and layer.isValid():
        new_layer = trasladar_capa(layer, target_center)
        QgsProject.instance().addMapLayer(new_layer)
        trasladadas.append(new_layer.name())

print("\n✅ Proceso completado:")
print(f"   Capas trasladadas: {len(trasladadas)}")
print(f"   Guardadas en: {output_gpkg}")