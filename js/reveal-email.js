(function () {
  var style = document.createElement('style')
  style.textContent = '.reveal-email{background:none;border:0;padding:0;margin:0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer}'
  document.head.appendChild(style)

  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('.reveal-email')
    if (!button) return

    var address = atob(button.getAttribute('data-e')).split('').reverse().join('')
    var link = document.createElement('a')
    link.href = 'mailto:' + address
    link.textContent = address
    button.replaceWith(link)
  })
})()
