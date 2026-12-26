// Fibonacci · a sunflower lattice unfurls in the wake of the caret.
// Vogel's model: radius = sqrt(n), angle = n * pi * (3 - sqrt(5)).
void mainImage(out vec4 color, in vec2 pixel) {
    color = texture(iChannel0, pixel / iResolution.xy);
    float t = max(0.0, iTime - iTimeCursorChange);
    if (t > 1.1 || iFocus == 0) return;

    float h = max(iCurrentCursor.w, 14.0);
    vec2 center = iCurrentCursor.xy + vec2(iCurrentCursor.z, -h) * .5;
    vec2 p = (pixel - center) / h;
    float r = length(p);
    float extent = 5.6 * (1.0 - exp(-5.0*t));
    if (r > extent + .4 || r < .4) return;

    float pitch = .365;
    float radius = r / pitch;
    float angle = atan(p.y, p.x) - .8*t;
    float fade = (1.0 - smoothstep(.12, 1.1, t)) * smoothstep(-.3, .45, extent-r);
    vec3 light = vec3(0.0);

    // Only seeds within half a radial unit can touch this fragment.
    float first = max(2.0, ceil((radius-.5)*(radius-.5)));
    float last = floor((radius+.5)*(radius+.5));
    for (float n = first; n <= last; n += 1.0) {
        float theta = angle - n*2.39996323;
        float dr = sqrt(n) - radius;
        float arc = radius * sin(theta);
        if (cos(theta) < 0.0) continue;
        float dist = length(vec2(dr, arc));
        float spark = exp(-dist*dist*39.0);
        float halo = exp(-dist*dist*10.0);
        float pulse = .5 + .5*cos(n*.1483 - 17.0*t);
        vec3 tint = mix(vec3(.98,.29,.035), vec3(.13,1.0,.72), pulse);
        light += tint * (.78*spark + .19*halo) * (.55 + .45*pulse);
    }
    color.rgb += (1.0-color.rgb) * light * fade * color.a;
}
