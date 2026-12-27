// Script clasico a proposito: tiene que funcionar aunque los modulos del juego no carguen.
(function () {
  var cargando = function () { return document.body.dataset.estado === 'cargando'; };
  var decir = function (texto) { if (cargando()) document.getElementById('espera').textContent = texto; };
  if (location.protocol === 'file:') {
    decir('El juego no funciona abriendo este archivo directamente. Abre jugar.bat, que está en la misma carpeta.');
    return;
  }
  var fallo = function () { decir('El juego no pudo arrancar. Recarga la página con Ctrl + F5.'); };
  window.addEventListener('error', fallo, true);
  window.addEventListener('unhandledrejection', fallo);
  setTimeout(function () { decir('Está tardando más de lo normal. Si no avanza, recarga la página con Ctrl + F5.'); }, 20000);
})();
