// Soliton · three precessing orbit planes in a breathing probability cloud.
void mainImage(out vec4 color, in vec2 pixel) {
    color = texture(iChannel0, pixel / iResolution.xy);
    if (iFocus == 0) return;
    vec3 ctl = iPalette[254].rgb;
    bool live = abs(ctl.b - 173.0/255.0) < .003 && ctl.g < .003;
    vec3 band = live ? iPalette[255].rgb : vec3(0.0);
    float phase = live ? 6.2831853 * ctl.r : 0.0;
    float age = max(0.0, iTime - iTimeCursorChange);
    float kick = exp(-2.1*age);
    float h = max(14.0, iCurrentCursor.w);
    vec2 center = iCurrentCursor.xy + vec2(iCurrentCursor.z,-h)*.5;
    vec2 p = (pixel-center)/h;
    float r = length(p);
    if (r > 6.5 || r < .26) return;

    float time = iTime*.48 + phase;
    float radius = 2.65 + .26*sin(time) + .78*band.r + .52*kick;
    // A passing photon compresses the cloud towards the new cursor.
    float front = r - 4.2*age;
    p *= 1.0 + .19*exp(-front*front)*kick;
    vec2 axis = vec2(cos(time),sin(time));
    float lobe = dot(p,axis) / r;
    float density = lobe*lobe * r*r * exp(-.54*r*r);
    vec3 ice = vec3(.17,.76,.96);
    vec3 gold = vec3(1.,.61,.22);
    vec3 light = mix(ice,gold,.5+.5*lobe) * (.10+.14*band.g) * density;

    for (int i=0; i<3; ++i) {
        float k = float(i);
        float angle = 1.047198*k + .28*iTime + .35*sin(time+k) + .32*kick;
        vec2 a = vec2(cos(angle),sin(angle));
        vec2 q = vec2(dot(p,a),dot(p,vec2(-a.y,a.x)));
        float tilt = .36 + .15*cos(time+2.1*k);
        vec2 ellipse = vec2(q.x,q.y/tilt);
        float d = abs(length(ellipse)-radius);
        float orbit = (.07+.09*band.g)*exp(-d*13.0) + .021*exp(-d*2.8);
        float theta = iTime*(1.25+.24*k) + 2.0944*k + phase + .55*kick;
        vec2 dir = vec2(cos(theta),sin(theta));
        vec2 offset = q - radius * vec2(dir.x,dir.y*tilt);
        float d2 = dot(offset,offset);
        float tail = smoothstep(.76,1.0,dot(ellipse,dir)/max(length(ellipse),.01));
        float glow = (.34 + band.b*.5)*exp(-12.0*d2);
        vec3 tint = mix(ice,gold, .5+.5*cos(k*2.0944+band.b));
        light += tint*(orbit*(1.0+3.4*tail)+glow) + vec3(.9,.93,1.)*exp(-180.0*d2);
    }
    float mask = 1.0-smoothstep(.10,.32,length(color.rgb));
    float energy = .46 + .54*kick + .54*band.r;
    color.rgb += min(light*energy,vec3(.84))*color.a*mask*smoothstep(.32,.68,r);
}
