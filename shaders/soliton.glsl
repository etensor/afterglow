// Soliton · a compact wave packet with a dispersive tail.
// Estimate whitespace from contrast inside the cell the cursor just left.
// Use the step width because a bar cursor can be only one pixel wide.
float blankStep(vec2 stepPx, float height) {
    if (abs(stepPx.y) > height * .5) return 1.0;
    if (stepPx.x < .16 * height || stepPx.x > .95 * height) return 0.0;
    vec2 cell = vec2(stepPx.x, -height);
    vec3 lo = vec3(1.0), hi = vec3(0.0);
    for (int y = 1; y <= 5; ++y) {
        for (int x = 1; x <= 3; ++x) {
            vec2 pos = iPreviousCursor.xy + vec2(float(x)/4.0, float(y)/6.0) * cell;
            vec3 c = texture(iChannel0, pos / iResolution.xy).rgb;
            lo = min(lo, c);
            hi = max(hi, c);
        }
    }
    return 1.0 - smoothstep(.025, .11, length(hi - lo));
}

void mainImage(out vec4 color, in vec2 pixel) {
    color = texture(iChannel0, pixel / iResolution.xy);
    float t = max(0.0, iTime - iTimeCursorChange);
    vec2 jump = iCurrentCursor.xy - iPreviousCursor.xy;
    if (iFocus == 0 || t > .82 || length(jump) < .5) return;

    float h = max(iCurrentCursor.w, 12.0);
    vec2 origin = iCurrentCursor.xy + .5 * vec2(iCurrentCursor.z, -h);
    vec2 p = (pixel - origin) / h;
    float r = length(p);
    if (r > 1.8 + 14.0*t || r < .34) return;
    float word = blankStep(jump, h);
    float life = mix(.39, .82, word);
    if (t > life) return;

    // Propagate the envelope more slowly than its crests. Shear the
    // wavefront slightly into six lobes as the packet spreads.
    float a = atan(p.y, p.x);
    float d = r + .075 * r * sin(6.0*a - 9.0*t) - (.42 + mix(8.0, 13.0, word)*t);
    float u = d / (.43 + 1.4*t);
    float packet = exp(-u*u) * (1.0 - smoothstep(.09, life, t));
    float phase = 10.0*d + 2.0*d*d - 14.0*t;
    vec3 spectrum = .52 + .48*cos(vec3(0.0, 2.1, 4.2) + 2.9*d + 5.0*t + word);
    float crest = .5 + .5*cos(phase);
    float energy = packet * (.16 + .61*crest*crest) * (.8 + word*.2);
    color.rgb += (1.0-color.rgb) * spectrum * energy * color.a;
}
