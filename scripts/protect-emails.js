#!/usr/bin/env node
// Replaces plain mailto links in the built presskit with a "Show email" button.
// The address is stored reversed + base64 encoded and only rebuilt on click,
// so it never appears in the HTML that crawlers read.
//
// Usage: node scripts/protect-emails.js build

const fs = require('fs')
const path = require('path')

const root = path.resolve(process.argv[2] || 'build')
const SCRIPT_NAME = 'reveal-email.js'

const CLIENT_SCRIPT = `(function () {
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
`

const MAILTO = /<a href="mailto:([^"]+)">\s*\1\s*<\/a>/g

function encode (address) {
  return Buffer.from(address.split('').reverse().join('')).toString('base64')
}

function walk (dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return entry.name === '.git' ? [] : walk(full)
    return entry.name.endsWith('.html') ? [full] : []
  })
}

fs.mkdirSync(path.join(root, 'js'), { recursive: true })
fs.writeFileSync(path.join(root, 'js', SCRIPT_NAME), CLIENT_SCRIPT)

for (const file of walk(root)) {
  const html = fs.readFileSync(file, 'utf8')
  if (!MAILTO.test(html)) continue
  MAILTO.lastIndex = 0

  let output = html.replace(MAILTO, (_, address) =>
    `<button type="button" class="reveal-email" data-e="${encode(address)}">Show email</button>`
  )

  if (!output.includes(SCRIPT_NAME)) {
    const rel = path.relative(path.dirname(file), path.join(root, 'js', SCRIPT_NAME)).split(path.sep).join('/')
    const src = rel.startsWith('.') ? rel : './' + rel
    output = output.replace('</body>', `  <script src="${src}"></script>\n  </body>`)
  }

  fs.writeFileSync(file, output)
  console.log('protected', path.relative(root, file))
}
