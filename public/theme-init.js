(function () {
  try {
    var root = document.documentElement
    root.dataset.skin = 'tacto'
    try { localStorage.removeItem('tacto-skin') } catch (e) { void e }
    if (localStorage.getItem('tacto-theme') === 'oscuro') {
      root.dataset.theme = 'oscuro'
      root.classList.add('dark')
      var meta = document.querySelector('meta[name="theme-color"]')
      if (meta) meta.setAttribute('content', '#000000')
    } else {
      root.dataset.theme = 'claro'
    }
  } catch { /* almacenamiento no disponible */ }
})()
