(function () {
  try {
    var root = document.documentElement
    var theme = localStorage.getItem('tacto-theme')
    var skin = localStorage.getItem('tacto-skin')
    if (theme === 'oscuro') {
      root.dataset.theme = 'oscuro'
      root.classList.add('dark')
      var meta = document.querySelector('meta[name="theme-color"]')
      if (meta) meta.setAttribute('content', '#0c0c0b')
    } else {
      root.dataset.theme = 'claro'
    }
    if (['tacto', 'cobalto', 'bosque', 'chicle', 'lima'].indexOf(skin) >= 0) root.dataset.skin = skin
  } catch { /* almacenamiento no disponible */ }
})()
