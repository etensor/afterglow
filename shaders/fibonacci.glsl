// Fibonacci · golden-angle stars. Two consecutive Fibonacci numbers give
// a local basis for the spiral, so even the outer edge costs four probes.
vec2 nearestStar(float radius, float turns) {
    const float phi = 1.618034;
    const float alpha = .38196601;
    float k = max(3.0, floor(log(max(1.0,5.3*radius))/log(phi)));
    vec2 stepN = floor(pow(vec2(phi),vec2(k,k+1.0))*.4472136 + .5);
    vec2 stepT = fract(stepN*alpha+.5)-.5;
    mat2 basis = mat2(stepN.x,stepT.x,stepN.y,stepT.y);
    vec2 cell = floor(inverse(basis)*vec2(radius*radius,turns));
    vec2 best = vec2(10.0,0.0);
    for (int i=0; i<4; ++i) {
        vec2 coord = basis*(cell+vec2(i%2,i/2));
        float radial = sqrt(max(0.0,coord.x))-radius;
        float arc = 6.2831853*radius*(coord.y-turns);
        float dist = radial*radial + arc*arc;
        if (dist < best.x) best = vec2(dist,coord.x);
    }
    return best;
}

void mainImage(out vec4 color, in vec2 pixel) {
    color = texture(iChannel0,pixel/iResolution.xy);
    if (iFocus == 0) return;
    vec3 ctl = iPalette[254].rgb;
    bool live = abs(ctl.b - 173.0/255.0) < .003 && ctl.g < .003;
    vec3 band = live ? iPalette[255].rgb : vec3(0.0);
    float phase = live ? ctl.r*6.2831853 : 0.0;
    float age = max(0.0,iTime-iTimeCursorChange);
    float h = max(14.0,iCurrentCursor.w);
    vec2 p = (pixel-iCurrentCursor.xy-vec2(iCurrentCursor.z,-h)*.5)/h;
    float r = length(p);
    if (r > 17.0 || r < .45) return;

    float swell = 1.0-exp(-.94*age);
    float front = r-5.9*age;
    float impulse = exp(-.38*front*front);
    float extent = 8.0 + 6.0*swell + 2.6*band.r;
    float fade = 1.0-smoothstep(.38*extent,extent,r);
    if (fade < .001) return;
    float clock = .24*iTime+phase;
    float turns = (atan(p.y,p.x)-.104*iTime-.13*sin(clock)-.04*impulse)/6.2831853;
    float pitch = .46 + .027*swell + .015*band.r;
    vec2 seed = nearestStar(r*(1.0+.044*impulse)/pitch,turns);
    float glint = .5+.5*cos(seed.y*2.1-clock*2.0);
    float arm = .5+.5*cos(18.85*turns + .98*r - clock);
    vec3 dust = mix(vec3(.29,.57,.73),vec3(.52,.80,.69),arm);
    vec3 tint = mix(dust,vec3(1.0,.69,.36),smoothstep(.68,1.0,glint+.13*band.b));
    float star = exp(-seed.x*52.0)+.19*exp(-seed.x*9.0);
    float power = .23+.21*glint+.22*band.g+.3*impulse+.12*arm;
    float ink = 1.0-smoothstep(.10,.31,length(color.rgb));
    color.rgb += tint*(star*power+.026*arm*arm)*fade*ink*color.a;
}
