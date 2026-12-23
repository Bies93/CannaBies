// Secondary movement in the built world. uv.y stores distance from each tether.
export const cityMotion = `
 if (color.a > 39.5 && color.a < 40.5) {
    float wave = clock*2.7 + p.x*.81 + p.z*.53;
    float tail = abs(uv.y);
    p.x += (.071*sin(wave)+.038*sin(wave*2.6))*uv.x;
    p.y += .093*uv.x*sin(wave) + tail*(.033*cos(wave*2.0) - .056);
    C *= 1.069 - .175*tail;
 } else if (color.a > 40.5 && color.a < 41.5) {
    float wave = clock*2.7 + p.x*.81 + p.z*.53;
    surface=10.;
    float tail = uv.y;
    p.x += (.09 + .041*sin(wave*1.6))*tail;
    p.z += (.10*sin(wave)+.038*sin(wave*2.11))*tail;
    p.y += .036*(1.+cos(wave))*tail;
 } else if (color.a > 41.5 && color.a < 42.5) {
    p.x += .102*sin(clock*1.94+p.y*5.7+p.x*2.1);
    p.y += .036*cos(clock*2.62+p.y*6.1+p.z);
 } else if (color.a > 42.5 && color.a < 43.5) {
    float beam = max(0.,dot(n.xz,vec2(cos(clock*1.42),sin(clock*1.42))));
    surface = 3.;
    C *= .44 + .91*beam*beam;
 } else if (color.a > 43.5 && color.a < 44.5) {
    p.x += .048*sin(clock*3.1+p.y*1.47);
    surface = 3.;
    C *= .78 + .22*sin(clock*4.9+p.y*64.);
 } else if (color.a > 44.5 && color.a < 45.5) {
    surface = 3.;
    C *= .45 + .62*smoothstep(-.4,.4, sin(clock*3.28+dot(p.xz,vec2(4.31,5.24))));
 }
`
