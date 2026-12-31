# Karma Enterprises website

Product website for KAYNOXX elevator traction machines, in plain HTML, CSS and JavaScript. There is no build step: any static web host can serve this folder.

- `index.html`: page content
- `css/style.css`: design
- `js/data.js`: machine specifications and FAQ answers
- `js/app.js`: catalog, comparison, selector, simulator and quote form
- `js/config.js`: Web3Forms access key for the quote form

## Turn on the quote form

Create a free access key at [web3forms.com](https://web3forms.com) with the inbox that should receive requests, then paste it into `js/config.js`. Until then, the form opens the visitor's email app.
