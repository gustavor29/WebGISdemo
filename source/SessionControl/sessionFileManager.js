class SessionFileManager {
  constructor(map) {
      this.map = map;
      this._fileInput = null;
  }

  async saveSession() {
      try {
          // 1. Preparar datos
          const sessionData = {
              viewport: {
                  center: this.map.getCenter(),
                  zoom: this.map.getZoom()
              },
              catalogLayers: this._getActiveCatalogLayers(),
              userLayers: this._getUserLayersData()
          };

          // 2. Crear y descargar archivo
          const blob = new Blob([JSON.stringify(sessionData, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `map_session_${new Date().toISOString().slice(0, 10)}.json`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);

          return 'Sesión guardada exitosamente';
      } catch (error) {
          console.error('Error al guardar sesión:', error);
          throw error;
      }
  }

  async restoreSession() {
      try {
          // Limpiar input previo
          if (this._fileInput) {
              document.body.removeChild(this._fileInput);
          }

          // Crear input file
          this._fileInput = document.createElement('input');
          this._fileInput.type = 'file';
          this._fileInput.accept = '.json';
          this._fileInput.style.display = 'none';
          document.body.appendChild(this._fileInput);

          return new Promise((resolve, reject) => {
              this._fileInput.onchange = async (e) => {
                  const file = e.target.files[0];
                  if (!file) return reject('No se seleccionó archivo');

                  try {
                      const sessionData = await this._parseSessionFile(file);
                      await this._applySession(sessionData);
                      resolve('Sesión restaurada exitosamente');
                  } catch (error) {
                      reject(error.message);
                  } finally {
                      document.body.removeChild(this._fileInput);
                      this._fileInput = null;
                  }
              };
              this._fileInput.click();
          });
      } catch (error) {
          throw new Error(`Error al restaurar: ${error.message}`);
      }
  }

  async _parseSessionFile(file) {
      return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => {
              try {
                  resolve(JSON.parse(e.target.result));
              } catch {
                  reject('El archivo no es un JSON válido');
              }
          };
          reader.onerror = () => reject('Error al leer el archivo');
          reader.readAsText(file);
      });
  }

  async _applySession(sessionData) {
    try {
        // 1. Limpiar capas existentes
        this._clearCurrentLayers();

        // 2. Restaurar vista
        this.map.setView(sessionData.viewport.center, sessionData.viewport.zoom);

        // 3. Restaurar capas del catálogo
        await this._restoreCatalogLayers(sessionData.catalogLayers);

        // 4. Restaurar capas de usuario
        this._restoreUserLayers(sessionData.userLayers);

    } catch (error) {
        console.error('Error al restaurar sesión:', error);
        throw error;
    }
  }

  async _restoreCatalogLayers(layerIds) {
    if (!layerIds || !Array.isArray(layerIds)) return;
    console.log("[SessionManager] Restaurando capas catálogo:", layerIds);

    for (const layerId of layerIds) {
        try {
            // <<< Usa [data-layer-id="..."] en lugar de .layer-checkbox >>>
            const checkbox = document.querySelector(`input[type="checkbox"][data-layer-id="${layerId}"]`);

            if (checkbox) {
                if (!checkbox.checked) { // Solo actuar si no está ya marcado
                     console.log(`   [SessionManager] Activando checkbox para: ${layerId}`);
                    checkbox.checked = true;
                    // Simular evento de cambio para activar la carga
                    const event = new Event('change', { bubbles: true }); // Asegurar bubbles
                    checkbox.dispatchEvent(event);
                    // <<< AÑADIDO: Pequeña pausa opcional entre activaciones >>>
                    // A veces, disparar muchos eventos 'change' seguidos puede causar problemas.
                    // Una pequeña pausa puede ayudar. Descomenta si sospechas problemas de concurrencia.
                    // await new Promise(resolve => setTimeout(resolve, 50)); // Pausa de 50ms
                } else {
                     console.log(`   [SessionManager] Checkbox ${layerId} ya estaba activo.`);
                }
            } else {
                 console.warn(`   [SessionManager] No se encontró checkbox para capa catálogo: ${layerId}`);
            }
        } catch (error) {
            console.warn(`[SessionManager] No se pudo procesar la restauración de capa ${layerId}:`, error);
        }
    }
     console.log("[SessionManager] Fin restauración capas catálogo.");
  }

  _restoreUserLayers(userLayersData) { 
    if (!userLayersData || !Array.isArray(userLayersData)) return;
    console.log(`[SessionManager] Restaurando ${userLayersData.length} capas de usuario...`);

    userLayersData.forEach((layerData, index) => {
        // Validar datos mínimos
        if (!layerData || !layerData.data || !layerData.originalFilename) {
            console.warn(`[SessionManager] Datos inválidos para capa usuario índice ${index}, omitiendo.`);
            return;
        }
        try {
            const styleToApply = layerData.style || this._getRandomStyle(); // Usar estilo guardado o generar uno nuevo
            console.log(`   [SessionManager] Restaurando '${layerData.originalFilename}' con estilo:`, styleToApply);

            const vectorLayer = L.geoJSON(layerData.data, {
                style: styleToApply,
                pointToLayer: (feature, latlng) => L.circleMarker(latlng, {
                    radius: 6, fillColor: styleToApply?.color || this._getRandomColor(),
                    color: "#000", weight: 1, opacity: 1, fillOpacity: 0.8
                }),
                // <<< Re-aplicar marcas y datos guardados >>>
                _isUserLayer: true,
                _userStyle: styleToApply, // Guardar el estilo APLICADO
                _originalFilename: layerData.originalFilename,
                _userLayerId: layerData.userLayerId || `user_${Date.now()}_${index}` // Usar ID guardado o generar nuevo
            });

            vectorLayer.addTo(this.map);
            console.log(`   [SessionManager] Capa '${layerData.originalFilename}' añadida al mapa.`);

            // <<< Re-registrar en window.userLayers >>>
            const layerId = vectorLayer.options._userLayerId; // Usar el ID asignado/restaurado
            window.userLayers[layerId] = vectorLayer;
            console.log(`   [SessionManager] Capa registrada en window.userLayers con ID: ${layerId}`);

        } catch (error) {
            console.error(`❌ [SessionManager] Error restaurando capa usuario '${layerData.originalFilename}':`, error);
        }
    });
     console.log("[SessionManager] Fin restauración capas usuario.");
  }


  _clearCurrentLayers() {
    // Limpiar capas de usuario (sin cambios)
    Object.values(window.userLayers || {}).forEach(layer => {
        if (this.map.hasLayer(layer)) this.map.removeLayer(layer);
    });
    window.userLayers = {};
    console.log("[SessionManager] Capas de usuario limpiadas.");

    // Desactivar capas del catálogo (MODIFICADO SELECTOR)
    // <<< Usa [data-layer-id] en lugar de .layer-checkbox >>>
    const catalogCheckboxes = document.querySelectorAll('input[type="checkbox"][data-layer-id]:checked');
    console.log(`[SessionManager] Desmarcando ${catalogCheckboxes.length} checkboxes de catálogo...`);
    catalogCheckboxes.forEach(checkbox => {
        checkbox.checked = false;
        checkbox.indeterminate = false;
        // Disparar evento para que la lógica de cargarCapas quite la capa
        checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  _getActiveCatalogLayers() {
    // <<< Usa [data-layer-id] en lugar de .layer-checkbox >>>
    return Array.from(document.querySelectorAll('input[type="checkbox"][data-layer-id]:checked'))
        .map(checkbox => checkbox.dataset.layerId) // Obtener el valor del atributo
        .filter(Boolean); // Filtrar posibles valores nulos/vacíos
    }

  _getUserLayersData() {
    console.log("[SessionManager] Iniciando _getUserLayersData...");
    const userLayersObject = window.userLayers || {};
    console.log("[SessionManager] window.userLayers encontrado:", userLayersObject);
    const layersArray = Object.values(userLayersObject);
    console.log(`[SessionManager] ${layersArray.length} capas encontradas en window.userLayers.`);

    const filteredLayers = layersArray.filter(layer => {
        const isUser = layer && layer.options && layer.options._isUserLayer === true;
        // <<< Log Detallado del Filtro >>>
        const layerId = layer?.options?._userLayerId || 'ID_DESCONOCIDO';
        console.log(`[SessionManager] Filtrando capa ${layerId}: ¿Tiene _isUserLayer===true?`, isUser, layer?.options);
        return isUser;
    });
    console.log(`[SessionManager] ${filteredLayers.length} capas pasaron el filtro _isUserLayer.`);

    const mappedData = filteredLayers.map((layer, index) => {
        const layerId = layer.options._userLayerId || `user_idx_${index}`;
        try {
            console.log(`[SessionManager] Mapeando capa ${layerId}: Intentando toGeoJSON()...`);
            const geojson = layer.toGeoJSON();
            if (geojson.bbox) delete geojson.bbox; // Limpiar bbox
            const style = layer.options._userStyle || layer.options.style; // Priorizar _userStyle
            const filename = layer.options._originalFilename || `capa_usuario_${index+1}`;
             console.log(`   -> Mapeo exitoso para ${layerId}. Estilo:`, style, "Nombre:", filename);
            return {
                // <<< Guardar el ID interno que generamos >>>
                userLayerId: layerId, 
                originalFilename: filename,
                style: style,
                data: geojson // El GeoJSON real
            };
        } catch (e) {
            console.error(`❌ [SessionManager] Error en toGeoJSON() para capa ${layerId}:`, e);
            return null; // Devolver null si falla la conversión
        }
    });

    // Filtrar resultados nulos del mapeo
    const finalData = mappedData.filter(item => item !== null);
    console.log("[SessionManager] Datos finales de capas de usuario para guardar:", finalData);
    return finalData;
}
  _getRandomColor() {
    const letters = "0123456789ABCDEF";
    let color = "#";
    for (let i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
  }

  _getRandomStyle() {
      return {
          color: this._getRandomColor(),
          fillOpacity: 0.7,
          weight: 2
      };
  }

}