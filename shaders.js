export const vertexShader = `
   varying vec2 vUv;
   void main() {
   
   vUv = uv;
   gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
   }
`;

export const fragmentShader = `
   uniform sampler2D uTexture;
   uniform vec2 uResolution;
   uniform vec2 uTextureSize;
   uniform vec2 uMouse;
   uniform float uParallaxStrength;
   uniform float uDistortionMultiplier;
   uniform float uGlassStrength;
   uniform float ustripesFrequency;
   uniform float uglassSmoothness;
   uniform float uEdgePadding;
   uniform float uTime;
   uniform float uRippleStrength;
   uniform float uRippleFrequency;
   uniform float uRippleSpeed;

   varying vec2 vUv;

   vec2 getCoverUV(vec2 uv, vec2 textureSize) {
    if (textureSize.x < 1.0 || textureSize.y < 1.0) return uv;

    vec2 s = uResolution / textureSize;
    float scale = max(s.x, s.y);

    vec2 scaledSize = textureSize * scale;
    vec2 offset = (uResolution - scaledSize) * 0.5;

    return (uv * uResolution - offset) / scaledSize;
   }

   float displacement(float  x, float num_stripes, float strength) {
     float modules = 1.0 / num_stripes;
     return  mod(x, modules) * strength;
   }

   float fractalGlass(float x) {
     float d = 0.0;
     for (int i = 0; i < 5; i++) {
        d += displacement(x  + float(i) * uglassSmoothness, ustripesFrequency,  uGlassStrength);
     }
        d = d / 11.0;
        return x + d;
   }

   float smoothEdge(float x, float padding) {
    float edge = padding;
    if (x < edge) {
     return smoothstep(0.0, edge, x);
    } else if (x > 1.0 - edge) {
     return smoothstep(1.0, 1.0 - edge, x); 
    }
     return 1.0;
   }

   vec2 rippleEffect(vec2 uv, vec2 center, float time) {
    vec2 diff = uv - center;
    float dist = length(diff);
    
    // Make ripple only appear near cursor with sharp falloff
    float radius = 0.3; // Ripple effect radius
    float falloff = smoothstep(radius, 0.0, dist);
    
    // Create ripple waves
    float ripple = sin(dist * uRippleFrequency - time * uRippleSpeed) * uRippleStrength;
    ripple *= falloff; // Apply falloff to contain ripple near cursor
    
    vec2 normal = normalize(diff + 0.0001); // Add small value to avoid division by zero
    return uv + normal * ripple;
   }

   void main(){
    vec2 uv = vUv;

    // Apply ripple effect first
    uv = rippleEffect(uv, uMouse, uTime);

    float originalX = uv.x;

    float edgeFactor = smoothEdge(originalX, uEdgePadding);

    float distortedX = fractalGlass(originalX);

    uv.x = mix(originalX, distortedX, edgeFactor);

    float distortionFactor = uv.x - originalX;

    float parallaxDirection = -sign(0.5 - uMouse.x);

    vec2 parallaxOffset = vec2(
     parallaxDirection * abs(uMouse.x - 0.5) * uParallaxStrength * (1.0 + abs(distortionFactor) * uDistortionMultiplier), 0.0
    );

    parallaxOffset *= edgeFactor;

    uv += parallaxOffset;

    vec2 coverUV = getCoverUV(uv, uTextureSize);

    if (coverUV.x < 0.0 || coverUV.x > 1.0 || coverUV.y < 0.0 || coverUV.y > 1.0) {
     coverUV = clamp(coverUV, 0.0, 1.0);
    }

    vec4 color = texture2D(uTexture, coverUV);

    gl_FragColor = color;
   }
`;