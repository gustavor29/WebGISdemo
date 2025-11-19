// assets/js/prefetchTiles.js
export const initTilePrefetching = (map) => {
    const prefetchZoomLevels = [8, 11, 14]; // Zooms para precargar
    
    const prefetch = (bounds, zoom) => {
      if (prefetchZoomLevels.includes(zoom)) {
        console.log(`Prefetching tiles para zoom ${zoom}`);
        // Lógica de precarga (ej: hacer peticiones HEAD)
      }
    };
  
    map.on('moveend', debounce(() => {
      prefetch(map.getBounds(), map.getZoom());
    }, 500));
  };