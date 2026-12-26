// Flux · the complex potential log((z-a)/(z-b)) of opposite line charges.
// Its imaginary part traces the field, its real part carries the sparks.
void mainImage(out vec4 color, in vec2 pixel) {
    color = texture(iChannel0, pixel / iResolution.xy);
    float t = max(0.0, iTime - iTimeCursorChange);
    if (t > .95 || iFocus == 0) return;

    float h = max(iCurrentCursor.w, 14.0);
    vec2 delta = (iCurrentCursor.xy - iPreviousCursor.xy) / h;
    float stride = length(delta);
    if (stride < .02) return;
    vec2 axis = delta / stride;
    vec2 p = (pixel - iCurrentCursor.xy - .5*vec2(iCurrentCursor.z,-h)) / h;
    float span = clamp(stride, 2.8, 10.0);
    vec2 z = vec2(dot(p, axis), dot(p, vec2(-axis.y,axis.x)));
    z.x += span*.5;
    float r = length(z);
    if (r > span*.5 + 4.0) return;

    vec2 a = z + vec2(span*.5,0.0);
    vec2 b = z - vec2(span*.5,0.0);
    float da = max(.025, length(a)), db = max(.025, length(b));
    float potential = log(da/db);
    float stream = atan(span*z.y, dot(a,b) + .00001);
    // The magnitude of the derivative converts angular spacing to pixels.
    float scale = h*da*db / span;
    float line = abs(fract(stream * (12.0/6.2831853) + .5)-.5) * .523599 * scale;
    float filament = .37*exp(-line*line*.85) + .072*exp(-line*.45);
    float beat = .5 + .5*cos(5.0*potential - 24.0*t + 2.0*sin(stream*3.0));
    float charge = pow(beat, 10.0);
    vec3 tint = mix(vec3(.70,.12,1.0), vec3(.015,.83,1.0), smoothstep(-1.8,1.8,potential));
    float edge = 1.0 - smoothstep(.5*span+.4,.5*span+4.0,r);
    float fade = edge * (1.0-smoothstep(.08,.95,t)) * smoothstep(.24,.66,db);
    color.rgb += (1.0-color.rgb) * tint * fade * filament * (.78+1.42*charge) * color.a;
}
