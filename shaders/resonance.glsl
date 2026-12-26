// Resonance · a bank of coupled oscillators along the bottom of the pane.
// The optional playback bridge sends three band envelopes and a phase
// accumulator through two surface-local palette entries.
void mainImage(out vec4 color, in vec2 pixel) {
    vec2 uv = pixel / iResolution.xy;
    color = texture(iChannel0, uv);
    if (uv.y > .36) return;
    vec3 control = iPalette[254].rgb;
    bool live = abs(control.b - 173.0/255.0) < .003 && control.g < .003;
    vec3 bands = live ? iPalette[255].rgb : vec3(.08,.07,.04);
    float phase = iTime*.58 + (live ? control.r*6.2831853 : 0.0);
    float x = uv.x*6.2831853;
    float kick = exp(-6.0*max(0.0,iTime-iTimeCursorChange));
    float key = kick * exp(-9.0*abs(uv.x-iCurrentCursor.x/iResolution.x));
    float amp = .024 + .082*bands.r + .032*key;
    vec3 light = vec3(0.0);
    for (int i=0; i<7; ++i) {
        float k = float(i)/6.0;
        float wave = sin(x + phase + k*1.4) * cos(2.0*x-phase+k);
        float harmonic = sin(5.0*x + 2.0*phase - k*2.3);
        float y = .038 + amp*(1.0 + wave) + k*.025 + (.008+.033*bands.g)*harmonic;
        float d = abs(uv.y-y)*iResolution.y;
        vec3 palette = .53 + .47*cos(vec3(0.0,2.1,4.2) + k*3.2 + 3.8*bands.b + sin(phase));
        float core = exp(-d*d*.6);
        float glow = exp(-.12*d);
        light += palette * (.19*core + .034*glow) * (.4+bands.g+.8*bands.b+key);
    }
    float ink = 1.0-smoothstep(.16,.34,max(color.r,max(color.g,color.b)));
    color.rgb += (1.0-color.rgb) * min(light,vec3(.65)) * color.a * ink;
}
