# Luminol Academy | Public design review

Chromium captures of production before the redesign and the local working copy after the SVG revision. The development indicator is hidden. Photography and text come from the site. The capture records one moment in the motion sequence.

| Route and viewport         | Before                                     | After                                                        |
| -------------------------- | ------------------------------------------ | ------------------------------------------------------------ |
| English home, 1400 × 850   | ![Original English hero](before-0.jpg)     | ![English hero with a brass arch](after-0.jpg)               |
| Arabic home, 390 × 850     | ![Original mobile layout](before-1.jpg)    | ![Mobile RTL hero with a woven ribbon](after-1.jpg)          |
| French schools, 1400 × 850 | ![Original school directory](before-2.jpg) | ![School directory with architectural linework](after-2.jpg) |

## Motion and accessibility

The linework projects seven sets of parametric curves into SVG. Pointer and scroll input change the viewing angle. Each visible composition settles after input stops. Calm Mode, reduced motion and data saving keep the angle fixed. A server-rendered wave remains when JavaScript is disabled. The decorative paths sit outside the accessibility tree.

The existing Three.js scenes, Lenis scrolling and GSAP motion remain in place. The new artwork needs no additional package or WebGL context.
