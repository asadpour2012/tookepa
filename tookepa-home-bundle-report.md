# Tookepa — Home Bundle Analysis

## Route `/`
- Entrypoint: `app/page`
- Initial JS: **293.8 KB** (6 assets)

## Webpack entrypoints

| Entry | JS assets | Raw JS |
|---|---:|---:|
| `main` | 3 | 336.9 KB |
| `main-app` | 4 | 343.1 KB |
| `app/_not-found/page` | 1 | 2.6 KB |
| `pages/_app` | 1 | 0.9 KB |
| `pages/_error` | 1 | 5.5 KB |
| `app/layout` | 2 | 143.9 KB |
| `app/manifest.webmanifest/route` | 1 | 0.1 KB |
| `app/sitemap.xml/route` | 1 | 0.1 KB |
| `app/robots.txt/route` | 1 | 0.1 KB |
| `app/(auth)/invite/page` | 2 | 143.9 KB |
| `app/(auth)/login/page` | 11 | 1341.2 KB |
| `app/about/page` | 5 | 191.5 KB |
| `app/contact/page` | 5 | 192.6 KB |
| `app/faq/page` | 5 | 189.6 KB |
| `app/lab/constellation/page` | 11 | 1348.8 KB |
| `app/pricing/page` | 5 | 193.6 KB |
| `app/page` | 6 | 293.8 KB |
| `app/(admin)/layout` | 2 | 10.0 KB |
| `app/(admin)/admin/page` | 2 | 144.4 KB |
| `app/(dashboard)/layout` | 2 | 10.1 KB |
| `app/(dashboard)/dashboard/page` | 1 | 2.9 KB |
| `app/(dashboard)/profile/page` | 1 | 4.1 KB |
| `app/(dashboard)/report/[id]/page` | 1 | 2.0 KB |

## Largest modules in `/` initial chunks

| Module | Size | Chunks |
|---|---:|---|

## Three.js / WebGL modules

| Placement | Module | Size | Chunks |
|---|---|---:|---|
| Async or other route | `../../node_modules/three/build/three.core.js` | 1561.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/fiber/dist/events-e51d7528.esm.js` | 839.8 KB | n/a |
| Async or other route | `../../node_modules/three/build/three.module.js` | 643.5 KB | n/a |
| Async or other route | `../../node_modules/postprocessing/build/index.js` | 619.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/postprocessing/dist/index.js + 14 modules` | 169.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/Facemesh.js` | 128.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/postprocessing/dist/index.js` | 89.1 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/SMAAPass.js` | 47.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/OrbitControls.js + 3 modules` | 37.3 KB | n/a |
| Async or other route | `./src/components/three/ConstellationScene.tsx + 6 modules` | 22.4 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/OutlinePass.js` | 20.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Splat.js` | 20.7 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/SSRPass.js` | 18.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/MeshTransmissionMaterial.js` | 18.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Caustics.js` | 16.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/MeshPortalMaterial.js` | 16.4 KB | n/a |
| Async or other route | `./src/components/three/HeroGalaxyScene.tsx` | 15.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/SpriteAnimator.js` | 14.5 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/Html.js` | 14.4 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/SAOPass.js` | 14.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/useSpriteLoader.js` | 14.0 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/UnrealBloomPass.js` | 12.2 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/SSAOPass.js` | 12.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/AccumulativeShadows.js` | 11.3 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Instances.js` | 11.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/fiber/dist/react-three-fiber.esm.js + 1 modules` | 10.0 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Bounds.js` | 9.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Cloud.js` | 8.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/index.js` | 8.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/ScrollControls.js` | 7.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/materials/WireframeMaterial.js` | 7.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/MeshReflectorMaterial.js` | 7.8 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/AdaptiveToneMappingPass.js` | 7.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/FaceControls.js` | 7.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/View.js` | 7.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/pivotControls/index.js` | 7.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Points.js` | 7.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/pivotControls/PlaneSlider.js` | 7.3 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/SpotLight.js` | 7.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/pivotControls/AxisRotator.js` | 7.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/materials/MeshReflectorMaterial.js` | 7.0 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/softShadows.js` | 7.0 KB | n/a |
| Async or other route | `../../node_modules/@react-three/fiber/dist/react-three-fiber.esm.js` | 6.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Environment.js` | 6.6 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/RenderPixelatedPass.js` | 6.5 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/pivotControls/ScalingSphere.js` | 6.5 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/pivotControls/AxisArrow.js` | 6.3 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/materials/MeshRefractionMaterial.js` | 6.3 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/Select.js` | 5.7 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/EffectComposer.js` | 5.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Sparkles.js` | 5.4 KB | n/a |
| Async or other route | `./src/components/three/TwinklingParticles.tsx` | 5.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Outlines.js` | 5.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/CameraControls.js` | 5.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/useEnvironment.js` | 5.2 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/SSAARenderPass.js` | 5.0 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Image.js` | 4.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Wireframe.js` | 4.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/DragControls.js` | 4.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/GizmoHelper.js` | 4.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Stage.js` | 4.6 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/TAARenderPass.js` | 4.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/TrailTexture.js` | 4.5 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/ContactShadows.js` | 4.5 KB | n/a |
| Async or other route | `./src/components/three/ConstellationScene.tsx` | 4.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Grid.js` | 4.3 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/GizmoViewcube.js` | 4.3 KB | n/a |
| Async or other route | `./src/components/three/GlowStars.tsx` | 4.3 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Decal.js` | 4.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/MotionPathControls.js` | 4.1 KB | n/a |
| Async or other route | `../../node_modules/three/examples/jsm/postprocessing/Pass.js` | 4.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/GizmoViewport.js` | 4.1 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/BloomPass.js` | 4.0 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Trail.js` | 4.0 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/RenderTexture.js` | 4.0 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/TransformControls.js` | 4.0 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/BokehPass.js` | 3.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/PerformanceMonitor.js` | 3.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/ShadowAlpha.js` | 3.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Fisheye.js` | 3.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/useBoxProjectedEnv.js` | 3.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/materials/ConvolutionMaterial.js` | 3.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Segments.js` | 3.3 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/CycleRaycast.js` | 3.3 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/VideoTexture.js` | 3.3 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/GlitchPass.js` | 3.3 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/LUTPass.js` | 3.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Stars.js` | 3.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/materials/SpotLightMaterial.js` | 3.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/PointerLockControls.js` | 3.0 KB | n/a |
| Async or other route | `./src/components/three/GalaxySun.tsx` | 2.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Clone.js` | 2.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/Loader.js` | 2.8 KB | n/a |
| Async or other route | `./src/components/three/StarConnector.tsx` | 2.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Sampler.js` | 2.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/materials/BlurPass.js` | 2.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/PresentationControls.js` | 2.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/MarchingCubes.js` | 2.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Bvh.js` | 2.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/MeshRefractionMaterial.js` | 2.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Effects.js` | 2.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Line.js` | 2.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/RenderCubeTexture.js` | 2.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Svg.js` | 2.7 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/AfterimagePass.js` | 2.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/OrbitControls.js` | 2.5 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/KeyboardControls.js` | 2.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/shapes.js` | 2.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/OrthographicCamera.js` | 2.3 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/WaterPass.js` | 2.3 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/MaskPass.js` | 2.3 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/PerspectiveCamera.js` | 2.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/RoundedBox.js` | 2.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Center.js` | 2.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/ArcballControls.js` | 2.2 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/RenderPass.js` | 2.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/CameraShake.js` | 2.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Lightformer.js` | 2.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Text3D.js` | 2.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/TrackballControls.js` | 2.0 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Fbo.js` | 2.0 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/MapControls.js` | 2.0 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/CubeTexturePass.js` | 1.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/MeshDistortMaterial.js` | 1.9 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/FilmPass.js` | 1.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/CubeCamera.js` | 1.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Texture.js` | 1.9 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/HalftonePass.js` | 1.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/DeviceOrientationControls.js` | 1.8 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/ShaderPass.js` | 1.8 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/DotScreenPass.js` | 1.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/FlyControls.js` | 1.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/GradientTexture.js` | 1.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/FaceLandmarker.js` | 1.7 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/Pass.js` | 1.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/CatmullRomLine.js` | 1.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/MeshWobbleMaterial.js` | 1.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/AsciiRenderer.js` | 1.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/QuadraticBezierLine.js` | 1.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Gltf.js` | 1.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/useAnimations.js` | 1.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Float.js` | 1.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/NormalTexture.js` | 1.5 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Ktx2.js` | 1.5 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/MatcapTexture.js` | 1.5 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Billboard.js` | 1.5 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/StatsGl.js` | 1.5 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/helpers/glsl/distort.vert.glsl.js` | 1.5 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/BBAnchor.js` | 1.5 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Text.js` | 1.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Edges.js` | 1.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Helper.js` | 1.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Hud.js` | 1.4 KB | n/a |
| Async or other route | `./src/components/three/GalaxyOrbits.tsx` | 1.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/PointMaterial.js` | 1.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Shadow.js` | 1.4 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/TexturePass.js` | 1.3 KB | n/a |
| Async or other route | `./src/components/three/GradientBackground.tsx` | 1.3 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Example.js` | 1.3 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/PositionalAudio.js` | 1.3 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/SavePass.js` | 1.3 KB | n/a |
| Async or other route | `../../node_modules/three-stdlib/postprocessing/ClearPass.js` | 1.3 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Sky.js` | 1.3 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Progress.js` | 1.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/FirstPersonControls.js` | 1.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/useIntersect.js` | 1.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Mask.js` | 1.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Resize.js` | 1.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/ScreenSizer.js` | 1.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/calculateScaleFactor.js` | 1.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Preload.js` | 1.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Stats.js` | 1.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/meshBounds.js` | 1.1 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/ComputedAttribute.js` | 1.0 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Backdrop.js` | 1.0 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/useDepthBuffer.js` | 1.0 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/CubicBezierLine.js` | 0.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/WebcamVideoTexture.js` | 0.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/CurveModifier.js` | 0.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/MultiMaterial.js` | 0.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/AdaptiveDpr.js` | 0.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/ScreenVideoTexture.js` | 0.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Detailed.js` | 0.9 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/ScreenQuad.js` | 0.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/shaderMaterial.js` | 0.8 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/ScreenSpace.js` | 0.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/CubeTexture.js` | 0.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/useContextBridge.js` | 0.7 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/useFont.js` | 0.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/useCamera.js` | 0.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/Fbx.js` | 0.6 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/AdaptiveEvents.js` | 0.5 KB | n/a |
| Async or other route | `./src/components/three/ConstellationClient.tsx` | 0.5 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/MeshDiscardMaterial.js` | 0.5 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/DetectGPU.js` | 0.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/useAspect.js` | 0.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/helpers/useEffectfulState.js` | 0.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/core/BakeShadows.js` | 0.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/helpers/environment-assets.js` | 0.4 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/useCursor.js` | 0.3 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/helpers/glsl/DefaultSpotlightShadowShadows.glsl.js` | 0.3 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/materials/DiscardMaterial.js` | 0.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/helpers/deprecated.js` | 0.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/helpers/constants.js` | 0.2 KB | n/a |
| Async or other route | `../../node_modules/@react-three/drei/web/pivotControls/context.js` | 0.1 KB | n/a |

## Hero scene

- `./src/components/three/HeroGalaxyScene.tsx`: not in root initial chunks; chunks n/a
  - imported by `./src/components/home/HeroSection.tsx` (import())

## Notes
- Sizes are raw JS bytes, not gzip/Brotli.
- Diagnostic only; it does not change application code.

