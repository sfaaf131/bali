(function () {
  try {
    var root = document.documentElement
    root.dataset.skin = 'tacto'
    try { localStorage.removeItem('tacto-skin') } catch (e) { void e }
    var stored = localStorage.getItem('tacto-theme')
    if (stored === 'dark' || stored === 'oscuro') {
      root.dataset.theme = 'dark'
      root.classList.add('dark')
      var meta = document.querySelector('meta[name="theme-color"]')
      if (meta) meta.setAttribute('content', '#000000')
    } else {
      root.dataset.theme = 'light'
    }
  } catch { /* storage unavailable */ }
})()
