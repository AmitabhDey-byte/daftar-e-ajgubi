shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
// GLB colours are linear. WebGL's Compatibility path lights in sRGB.
varying vec3 thread_tint;
void vertex() {
    thread_tint = OUTPUT_IS_SRGB ? pow(COLOR.rgb, vec3(0.45455)) : COLOR.rgb;
}
void fragment() {
    if (!FRONT_FACING) NORMAL = -NORMAL;
    ALBEDO = thread_tint;
    ROUGHNESS = 0.84;
    float edge = pow(1.0 - abs(dot(NORMAL, VIEW)), 3.0);
    EMISSION = thread_tint * (0.115 + 0.12 * edge);
}
