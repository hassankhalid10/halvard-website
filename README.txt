HALVARD WEBSITE - HOW TO RUN IT

EASIEST: unzip the folder, then double-click index.html.
Keep the "fonts" and "vendor" folders beside it. No server or internet needed.

If you want a localhost address instead, use any ONE of these.

1) VS Code
   Open the halvard-website folder, install the "Live Server" extension,
   then right-click index.html and choose "Open with Live Server".

2) Python (open a terminal inside the halvard-website folder)
   python -m http.server 8000
   Then open http://localhost:8000
   On Mac or Linux the command may be python3.

3) Node.js (open a terminal inside the halvard-website folder)
   npx serve
   Then open the address it shows.

4) XAMPP
   Copy the halvard-website folder into htdocs, start Apache,
   then open http://localhost/halvard-website

WHAT TO EDIT (all in index.html)
- Perfume names, notes and descriptions: search for "const P=["
- Bottle price: search for "24,500"
- Sample price: search for "900" (it appears in two places in the script)
- Colours: search for ":root" (page) and "const S=[" (3D scenes)

BEFORE GOING LIVE
Prices are placeholders, and the order form is a demo: it sends nothing and
takes no payment until you connect a shop or email service.
