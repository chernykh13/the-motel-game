shader_type canvas_item;
render_mode unshaded;

uniform sampler2D screen_texture : hint_screen_texture, repeat_disable, filter_linear;
uniform float vignette_strength : hint_range(0.0, 0.8) = 0.38;
uniform float grain_strength : hint_range(0.0, 0.12) = 0.028;
uniform float green_tint : hint_range(0.0, 0.5) = 0.18;
uniform float scanline_strength : hint_range(0.0, 0.08) = 0.012;
uniform float chromatic_offset : hint_range(0.0, 0.002) = 0.00045;

void fragment() {
	vec2 uv = SCREEN_UV;
	vec2 centered = (uv - vec2(0.5)) * vec2(1.0, 1.15);
	float radius = length(centered);
	vec2 direction = normalize(centered + vec2(0.00001));

	float edge = smoothstep(0.10, 0.82, radius);
	float offset = chromatic_offset * edge;

	vec3 color;
	color.r = textureLod(screen_texture, uv + direction * offset, 0.0).r;
	color.g = textureLod(screen_texture, uv, 0.0).g;
	color.b = textureLod(screen_texture, uv - direction * offset, 0.0).b;

	color = mix(color, color * vec3(0.84, 1.045, 0.92), green_tint);

	float vignette = 1.0 - smoothstep(0.28, 0.83, radius) * vignette_strength;
	color *= vignette;

	float frame_noise = floor(TIME * 24.0);
	float grain = fract(sin(dot(floor(FRAGCOORD.xy) + frame_noise, vec2(12.9898, 78.233))) * 43758.5453);
	color += (grain - 0.5) * grain_strength;

	float scanline = 0.5 + 0.5 * sin(uv.y * 720.0 * 3.14159265);
	color *= 1.0 - scanline * scanline_strength;

	COLOR = vec4(clamp(color, vec3(0.0), vec3(1.0)), 1.0);
}
