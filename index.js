document.addEventListener('DOMContentLoaded', function() {
  
  var Esri_NatGeoWorldMap = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}', {
	attribution: 'Tiles &copy; Esri &mdash; National Geographic, Esri, DeLorme, NAVTEQ, UNEP-WCMC, USGS, NASA, ESA, METI, NRCAN, GEBCO, NOAA, iPC',
	maxZoom: 16
  });

  var opentopo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: 'Map data: © OpenStreetMap contributors, SRTM | Map style: © OpenTopoMap (CC-BY-SA)'
  })

  var Esri_WorldImagery = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
  })

  var Esri_WorldShadedRelief = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri',
    maxZoom: 13
  })

  var Stadia = L.tileLayer('https://tiles.stadiamaps.com/tiles/stamen_watercolor/{z}/{x}/{y}.{ext}', {
    minZoom: 1,
    maxZoom: 16,
    attribution: '&copy; <a href="https://www.stadiamaps.com/" target="_blank">Stadia Maps</a> &copy; <a href="https://www.stamen.com/" target="_blank">Stamen Design</a> &copy; <a href="https://openmaptiles.org/" target="_blank">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    ext: 'jpg'
  })

  var Esri_WorldPhysical = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri &mdash; Source: US National Park Service',
    maxZoom: 8
  })

  var osmHOT = L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors, Tiles style by Humanitarian OpenStreetMap Team hosted by OpenStreetMap France'})

  let map = L.map('MapArea', {
    center: [51.505, -0.09],
    zoom:6,
    editable: true,
    layers: [osmHOT]
  });

  var baseMaps = {
    "Esri NatGeo World": Esri_NatGeoWorldMap, 
    "OpenStreetMap": osmHOT,
    "Esri World Imagery": Esri_WorldImagery,
    "ESRI World Physical": Esri_WorldPhysical,
    "Stadia": Stadia,
    "OpenTopoMap": opentopo
  };

  var layerControl;
  cargarCapas(map, baseMaps); 
  var scale = L.control.scale({position:'bottomleft'}).addTo(map);
  //var escalaNumControl = L.control.escalaNumerica().addTo(map);

  /* var ruler = new Ruler({
    unitSystem: 'metric',
    color: '#D20103'
  }).addTo(map); */

  L.Control.boxzoom({ position:'topleft' }).addTo(map);
  L.control.navbar().addTo(map);
  L.Control.qgsmeasure().addTo(map);
  L.control.medirArea({ position: 'topleft' }).addTo(map);
  L.control.cascadeButtons({ position: "topleft" }).addTo(map);
  /* L.control.exportarGeoJson({ position: 'topleft' }).addTo(map);
  L.control.sessionControl({ position: 'topleft' }).addTo(map); */
  L.control.mousePosition().addTo(map);
  /* L.control.northArrow({ 
        position: 'topright' 
        // imageUrl: 'ruta/alternativa/brujula.png', // Opcional: si quieres sobrescribir la ruta por defecto
        // size: 80 // Opcional: si quieres un tamaño diferente
    }).addTo(map); */
  //sessionControl = L.control.sessionControl({ position: 'topleft' }).addTo(map);
  /* const sessionManager = sessionControl._sessionManager; */
  /* window.sessionControl = sessionControl; */
});