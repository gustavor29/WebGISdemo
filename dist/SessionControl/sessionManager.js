class SessionManager {
    constructor() {
      this.sessionsFolder = 'data/sessions/';
    }
  
    async saveSession(sessionName) {
      // Añadir .json si no lo tiene
      const filename = sessionName.endsWith('.json') ? sessionName : `${sessionName}.json`;
      const filepath = `${this.sessionsFolder}${filename}`;
  
      // Validar si ya existe
      try {
        const response = await fetch(filepath);
        if (response.ok) {
          throw new Error(`¡La sesión "${filename}" ya existe!`);
        }
      } catch (error) {
        // Solo continuar si el archivo NO existe (error 404)
        if (!error.message.includes('404')) throw error;
      }
  
      // Crear datos de la sesión
      const sessionData = {
        viewport: {
          center: map.getCenter(),
          zoom: map.getZoom()
        },
        timestamp: new Date().toISOString()
      };
  
      // Simular guardado (en un entorno real, usa backend)
      await this._saveToBackend(filepath, sessionData);
      alert(`Sesión guardada: ${filename}`);
    }
  
    async _saveToBackend(filepath, data) {
      // Enviar datos al backend para guardar el archivo
      // Ejemplo con Fetch API (ajusta tu endpoint real):
      const response = await fetch('/api/sessions/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filepath, data })
      });
  
      if (!response.ok) throw new Error('Error al guardar la sesión');
    }
  }
  
  // Instancia global
  window.sessionManager = new SessionManager();