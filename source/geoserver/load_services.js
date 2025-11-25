// El código de abajo corresponde a la implementación del consumo de los servicios WMS y WFS
// de la capa Unidades Geológicas. 
// Este archivo ya está siendo apuntado desde index.html
// El servicio de Geoserver está inhbalitado en el inicio de Windows
// Para restaurarlo Win + R, services.msc, buscar Geoserver, clic derecho , Propiedades, Tipo de inicio -> Automático


/* var UG = L.tileLayer.wms('http://localhost:8080/geoserver/LabgeomUCV/wms', {
  layers: 'LabgeomUCV:UnidGeol',
  format: 'image/png',
  transparent: true,
  version: '1.3.0'
}) */
  /* var ug = L.geoJSON(null, {
    style: function (feature) {
        return { color: "#ff7800", weight: 2 };
    },
    onEachFeature: function (feature, layer) {
      layer.bindPopup(`<strong>Unidad:</strong> ${feature.properties.Unit_abbre}<br><strong>Litología:</strong> ${feature.properties.Lithology}<br><strong>Edad:</strong> ${feature.properties.Age}`);
    }
});
fetch('http://localhost:8080/geoserver/wfs?service=WFS&version=1.2.0&request=GetFeature&typeName=LabgeomUCV:UnidGeol&outputFormat=application/json')
  .then(response => response.json())
  .then(data => {
      ug.addData(data);
  })
  .catch(error => console.error('Error cargando WFS:', error)); */