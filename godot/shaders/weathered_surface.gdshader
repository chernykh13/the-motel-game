shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;

uniform vec4 base_color : source_color = vec4(0.16, 0.15, 0.13, 1.0);
uniform float surface_roughness : hint_range(0.0, 1.0) = 0.92;
uniform float stain_scale : hint_range(0.05, 4.0) = 0.42;
uniform float wear_strength : hint_range(0.0, 0.6) = 0.20;
uniform float wetness : hint_range(0.0, 1.0) = 0.0;
uniform sampler2D surface_pattern : source_color, repeat_enable, filter_linear_mipmap;
uniform float pattern_strength : hint_range(0.0, 1.0) = 0.0;
uniform float pattern_scale : hint_range(1.0, 32.0) = 12.0;

varying vec3 world_position;
varying vec2 wallpaper_uv;

float hash_3d(vec3 p) {
	p = fract(p * 0.1031);
	p += dot(p, p.yzx + 33.33);
	return fract((p.x + p.y) * p.z);
}

float noise_3d(vec3 p) {
	vec3 cell = floor(p);
	vec3 local = fract(p);
	local = local * local * (3.0 - 2.0 * local);

	float c000 = hash_3d(cell + vec3(0.0, 0.0, 0.0));
	float c100 = hash_3d(cell + vec3(1.0, 0.0, 0.0));
	float c010 = hash_3d(cell + vec3(0.0, 1.0, 0.0));
	float c110 = hash_3d(cell + vec3(1.0, 1.0, 0.0));
	float c001 = hash_3d(cell + vec3(0.0, 0.0, 1.0));
	float c101 = hash_3d(cell + vec3(1.0, 0.0, 1.0));
	float c011 = hash_3d(cell + vec3(0.0, 1.0, 1.0));
	float c111 = hash_3d(cell + vec3(1.0, 1.0, 1.0));

	float x00 = mix(c000, c100, local.x);
	float x10 = mix(c010, c110, local.x);
	float x01 = mix(c001, c101, local.x);
	float x11 = mix(c011, c111, local.x);
	float y0 = mix(x00, x10, local.y);
	float y1 = mix(x01, x11, local.y);
	return mix(y0, y1, local.z);
}

void vertex() {
	world_position = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wallpaper_uv = UV;
}

void fragment() {
	float broad = noise_3d(world_position * stain_scale);
	float fine = hash_3d(floor(world_position * 18.0));

	float weathering = mix(1.0 - wear_strength, 1.0 + wear_strength * 0.65, broad);
	float mottling = (fine - 0.5) * wear_strength * 0.30;
	float grain = (fine - 0.5) * 0.035;
	float variation = clamp(weathering + mottling + grain, 0.58, 1.22);
	float micro_noise = noise_3d(world_position * 31.0);
	float speckle = hash_3d(floor(world_position * 47.0));

	vec3 worn_color = base_color.rgb * variation;
	vec4 pattern_sample = texture(surface_pattern, wallpaper_uv * pattern_scale);
	vec3 patterned_color = mix(worn_color, pattern_sample.rgb, pattern_sample.a * pattern_strength);
	patterned_color *= 0.965 + micro_noise * 0.075 + (speckle - 0.5) * 0.025;

	// Old motel finishes collect darker grime near skirting, seams and floor level.
	float lower_dirt = 1.0 - smoothstep(0.0, 1.15, world_position.y);
	patterned_color *= 1.0 - lower_dirt * wear_strength * 0.10;
	ALBEDO = patterned_color;
	ROUGHNESS = clamp(surface_roughness - wetness * (0.25 + broad * 0.12) + (fine - 0.5) * 0.045 + (micro_noise - 0.5) * 0.05, 0.08, 1.0);
	METALLIC = wetness * 0.10;
	SPECULAR = mix(0.12, 0.28, wetness);
}
