// A slow aurora in Catppuccin mauve, blue and sapphire over a starry Mocha night.
// Pure vector, animated with CSS; kept short so Desktop draws it.
export const AURORA = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<style>
.a { transform-box: fill-box; transform-origin: center; animation: drift 48s ease-in-out infinite alternate; }
.b { animation-duration: 64s; animation-delay: -20s; }
.c { animation-duration: 80s; animation-delay: -40s; }
.s { animation: twinkle 9s ease-in-out infinite alternate; }
.s2 { animation-delay: -4s; }
@keyframes drift { from { transform: translate(-60px, 0) scale(1); } to { transform: translate(80px, 30px) scale(1.12); } }
@keyframes twinkle { from { opacity: 0.25; } to { opacity: 0.8; } }
</style>
<defs>
<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="90"/></filter>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#11111b"/><stop offset="1" stop-color="#1e1e2e"/></linearGradient>
</defs>
<rect width="1600" height="1000" fill="url(#sky)"/>
<g filter="url(#blur)" opacity="0.55">
<ellipse class="a" cx="300" cy="180" rx="420" ry="160" fill="#cba6f7"/>
<ellipse class="a b" cx="1250" cy="140" rx="460" ry="150" fill="#89b4fa"/>
<ellipse class="a c" cx="1350" cy="880" rx="380" ry="170" fill="#74c7ec"/>
<ellipse class="a b" cx="180" cy="900" rx="300" ry="140" fill="#b4befe"/>
</g>
<g fill="#cdd6f4">
<circle class="s" cx="120" cy="90" r="1.6"/><circle class="s s2" cx="420" cy="60" r="1.2"/>
<circle class="s" cx="760" cy="120" r="1.4"/><circle class="s s2" cx="1080" cy="70" r="1.8"/>
<circle class="s" cx="1460" cy="210" r="1.3"/><circle class="s s2" cx="1530" cy="560" r="1.5"/>
<circle class="s" cx="70" cy="520" r="1.3"/><circle class="s s2" cx="1500" cy="940" r="1.2"/>
<circle class="s" cx="60" cy="960" r="1.6"/><circle class="s s2" cx="980" cy="960" r="1.1"/>
</g>
</svg>`
