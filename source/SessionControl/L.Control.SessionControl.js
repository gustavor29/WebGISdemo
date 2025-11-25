// ================================================
// Archivo: L.Control.SessionControl.js
// v3 - Corregido: Instancia Manager y Listeners en onAdd con Arrow Functions
// ================================================
L.Control.SessionControl = L.Control.extend({
  options: {
    position: 'topleft' // O donde prefieras
  },

  onAdd: function(map) {
    this._map = map; // Guardar referencia al mapa
    console.log("[SessionControl] onAdd - INICIO");

    // --- 1. Crear Contenedor y Botón Principal ---
    const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control session-control');
    const button = L.DomUtil.create('a', '', container);
    button.innerHTML = '💾';
    button.href = '#';
    button.title = 'Save/Restore Session';
    this._container = container; // Guardar referencia al contenedor
    console.log("[SessionControl] onAdd - Botón principal creado.");

    // --- 2. Instanciar SessionFileManager ---
    try {
        if (typeof SessionFileManager === 'undefined') {
            throw new Error("La clase SessionFileManager no está definida.");
        }
        // <<< IMPORTANTE: La instancia se guarda en this._sessionManager >>>
        this._sessionManager = new SessionFileManager(this._map);
        console.log("[SessionControl] onAdd - SessionFileManager instanciado.");
    } catch(e) {
        console.error("❌ [SessionControl] onAdd - Error al instanciar SessionFileManager:", e);
        container.style.opacity = '0.5';
        container.title = 'Error al inicializar gestor de sesiones';
        return container; // Salir temprano
    }

    // --- 3. Listener para el Botón Principal (para abrir el modal) ---
    // Usar bind(this) o guardar contexto para llamar a _openModal
    L.DomEvent.on(button, 'click', L.DomEvent.stop)
              .on(button, 'click', this._openModal, this); // Correcto: usa el contexto del control
    console.log("[SessionControl] onAdd - Listener del botón principal configurado.");


    // --- 4. Configurar Listeners de los Botones del Modal (UNA SOLA VEZ) ---
    console.log("[SessionControl] onAdd - Configurando listeners del modal...");
    const modal = document.getElementById('sessionModal');
    const saveBtn = document.getElementById('saveSessionBtn');
    const restoreBtn = document.getElementById('restoreSessionBtn');
    const cancelBtn = document.getElementById('cancelSessionBtn');
    const closeBtn = modal ? modal.querySelector('.session-close') : null;

    if (modal && saveBtn && restoreBtn && cancelBtn && closeBtn) {
        // Limpiar listeners anteriores (buena práctica por si acaso)
        saveBtn.onclick = null; restoreBtn.onclick = null; cancelBtn.onclick = null; closeBtn.onclick = null;

        // --- Asignar nuevos listeners usando ARROW FUNCTIONS ---
        saveBtn.onclick = async () => { // Arrow function mantiene 'this'
          // 'this' aquí DENTRO se refiere a la instancia de SessionControl
          if (!this._sessionManager) { alert("Error: Gestor no inicializado."); return; }
          try {
              console.log("[SessionControl] Modal -> Guardar presionado.");
              const message = await this._sessionManager.saveSession(); // OK: this._sessionManager existe
              alert(message);
              modal.style.display = 'none'; // Ocultar modal
          } catch (error) { console.error("Error saveSession:", error); alert(`Error al guardar: ${error.message}`); }
        };

        restoreBtn.onclick = async () => { // Arrow function mantiene 'this'
           if (!this._sessionManager) { alert("Error: Gestor no inicializado."); return; }
           try {
               console.log("[SessionControl] Modal -> Restaurar presionado.");
               const message = await this._sessionManager.restoreSession(); // OK: this._sessionManager existe
               alert(message);
               modal.style.display = 'none'; // Ocultar modal
           } catch (error) { console.error("Error restoreSession:", error); alert(`Error al restaurar: ${error.message}`); }
        };

        // Función simple para cerrar (puede ser arrow o normal)
        const closeModal = () => {
            modal.style.display = 'none';
            console.log("[SessionControl] Modal cerrado.");
        };
        cancelBtn.onclick = closeModal;
        closeBtn.onclick = closeModal;

        console.log("[SessionControl] onAdd - Listeners del modal configurados.");
    } else {
        console.error("❌ [SessionControl] onAdd - No se encontraron todos los elementos del modal. Los botones del modal no funcionarán.");
        // El control principal seguirá existiendo, pero el modal no será funcional.
    }

    console.log("[SessionControl] onAdd - FIN. Devolviendo contenedor.");
    return container;
  }, // --- Fin de onAdd ---

  // --- _openModal ahora solo muestra el modal ---
  _openModal: function() {
    const modal = document.getElementById('sessionModal');
    if (modal) {
        console.log("[SessionControl] Abriendo modal...");
        modal.style.display = 'block';
    } else {
        console.error("❌ [SessionControl] _openModal - #sessionModal no encontrado.");
        alert("Error: No se puede abrir el diálogo de sesión.");
    }
  },

  // Opcional: Método onRemove para limpiar
  onRemove: function(map) {
      console.log("[SessionControl] onRemove - Limpiando...");
      // Quitar listener del botón principal
      if (this._container) {
          const button = this._container.querySelector('a');
          if (button) L.DomEvent.off(button, 'click', this._openModal, this);
      }
      // Limpiar listeners del modal (importante)
      const saveBtn = document.getElementById('saveSessionBtn');
      const restoreBtn = document.getElementById('restoreSessionBtn');
      const cancelBtn = document.getElementById('cancelSessionBtn');
      const closeBtn = document.getElementById('sessionModal')?.querySelector('.session-close');
      if(saveBtn) saveBtn.onclick = null;
      if(restoreBtn) restoreBtn.onclick = null;
      if(cancelBtn) cancelBtn.onclick = null;
      if(closeBtn) closeBtn.onclick = null;
      console.log("[SessionControl] onRemove - Listeners del modal limpiados.");

      this._sessionManager = null;
      this._map = null;
      this._container = null;
  }
});

// Factory (sin cambios)
L.control.sessionControl = function(options) {
  return new L.Control.SessionControl(options);
};