// Acid · slow liquid contours. One terminal sample, two domain warps.
void mainImage(out vec4 color, in vec2 pixel) {
    vec2 uv = pixel/iResolution.xy;
    color = texture(iChannel0,uv);
    float paper = 1.0-smoothstep(.103,.116,max(color.r,max(color.g,color.b)));
    if (paper <= 0.0) return;
    vec3 ctl = iPalette[254].rgb;
    bool live = abs(ctl.b - 173.0/255.0) < .003 && ctl.g < .003;
    vec3 band = live ? iPalette[255].rgb : vec3(0.0);
    float phase = live ? ctl.r*6.2831853 : 0.0;
    float t = .19*iTime;
    vec2 p = (pixel-.5*iResolution.xy)/iResolution.y;
    vec2 cursor = (pixel-iCurrentCursor.xy)/iResolution.y;
    float radius = length(cursor);
    float age = max(0.0,iTime-iTimeCursorChange);
    float front = 9.0*radius-3.2*age;
    float pull = exp(-.42*front*front)*exp(-1.1*age);
    p -= (.66*cursor+.36*vec2(-cursor.y,cursor.x))*pull;
    p *= 3.1 + .35*band.r;
    p += .56*sin(p.yx*1.65+vec2(t,-t)+.3*sin(phase));
    p += .26*cos(p.yx*2.64+vec2(-1.37*t,t)+.23*band.g);
    float field = sin(p.x+t)+cos(1.27*p.y-t)+.48*sin(1.68*(p.x+p.y)-t);
    float contour = .5+.5*cos(8.0*field+t+phase);
    float vein = contour*contour;
    vein *= vein;
    vein *= vein;
    vec3 hue = .52+.48*cos(vec3(.1,2.15,4.25)+field*2.1+t+.9*band.b);
    float envelope = .48+.52*smoothstep(.03,.62,length(uv-.5));
    float energy = .065+.045*band.r+.044*pull+(.075+.052*band.g)*vein;
    color.rgb += hue*energy*paper*color.a*envelope;
}
