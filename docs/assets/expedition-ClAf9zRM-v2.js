import"./index-BbmZz1gm-v2.js";import{$ as e,A as t,At as n,B as r,Bt as i,C as a,Ct as o,D as s,Dt as c,E as l,Et as u,F as d,Ft as f,G as p,H as m,Ht as h,I as g,It as _,J as v,K as y,L as b,Lt as x,M as ee,Mt as S,N as C,Nt as te,Ot as ne,P as w,Pt as re,Q as T,R as ie,Rt as ae,S as oe,St as se,T as ce,Tt as le,U as ue,Ut as de,V as fe,Vt as E,W as pe,X as me,Y as he,Z as ge,_t as _e,a as ve,at as ye,b as be,bt as xe,c as Se,ct as Ce,d as D,dt as we,et as O,ft as Te,g as Ee,gt as De,h as Oe,ht as ke,i as Ae,it as je,j as Me,jt as Ne,k,kt as Pe,l as A,lt as Fe,m as Ie,mt as Le,n as Re,nt as ze,o as Be,ot as Ve,q as He,r as Ue,rt as j,s as We,st as Ge,t as Ke,tt as qe,u as M,ut as Je,v as N,vt as P,w as Ye,wt as Xe,x as F,xt as Ze,y as Qe,yt as $e,z as et,zt as tt}from"./RoundedBoxGeometry-xokyJy7c-v2.js";var nt={name:`CopyShader`,uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`},rt=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error(`THREE.Pass: .render() must be implemented in derived pass.`)}dispose(){}},it=new we(-1,1,1,-1,0,1),at=new class extends D{constructor(){super(),this.setAttribute(`position`,new l([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute(`uv`,new l([0,2,0,0,2,0],2))}},ot=class{constructor(e){this._mesh=new O(at,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,it)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}},st=class extends rt{constructor(e,t=`tDiffuse`){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof Xe?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=ae.clone(e.uniforms),this.material=new Xe({name:e.name===void 0?`unspecified`:e.name,defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new ot(this.material)}render(e,t,n){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=n.texture),this._fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}},ct=class extends rt{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,n){let r=e.getContext(),i=e.state;i.buffers.color.setMask(!1),i.buffers.depth.setMask(!1),i.buffers.color.setLocked(!0),i.buffers.depth.setLocked(!0);let a,o;this.inverse?(a=0,o=1):(a=1,o=0),i.buffers.stencil.setTest(!0),i.buffers.stencil.setOp(r.REPLACE,r.REPLACE,r.REPLACE),i.buffers.stencil.setFunc(r.ALWAYS,a,0xffffffff),i.buffers.stencil.setClear(o),i.buffers.stencil.setLocked(!0),e.setRenderTarget(n),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),i.buffers.color.setLocked(!1),i.buffers.depth.setLocked(!1),i.buffers.color.setMask(!0),i.buffers.depth.setMask(!0),i.buffers.stencil.setLocked(!1),i.buffers.stencil.setFunc(r.EQUAL,1,0xffffffff),i.buffers.stencil.setOp(r.KEEP,r.KEEP,r.KEEP),i.buffers.stencil.setLocked(!0)}},lt=class extends rt{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}},ut=class{constructor(e,n){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),n===void 0){let r=e.getSize(new i);this._width=r.width,this._height=r.height,n=new de(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:t}),n.texture.name=`EffectComposer.rt1`}else this._width=n.width,this._height=n.height;this.renderTarget1=n,this.renderTarget2=n.clone(),this.renderTarget2.texture.name=`EffectComposer.rt2`,this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new st(nt),this.copyPass.material.blending=0,this.timer=new f}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){this.timer.update(),e===void 0&&(e=this.timer.getDelta());let t=this.renderer.getRenderTarget(),n=!1;for(let t=0,r=this.passes.length;t<r;t++){let r=this.passes[t];if(r.enabled!==!1){if(r.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(t),r.render(this.renderer,this.writeBuffer,this.readBuffer,e,n),r.needsSwap){if(n){let t=this.renderer.getContext(),n=this.renderer.state.buffers.stencil;n.setFunc(t.NOTEQUAL,1,0xffffffff),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),n.setFunc(t.EQUAL,1,0xffffffff)}this.swapBuffers()}ct!==void 0&&(r instanceof ct?n=!0:r instanceof lt&&(n=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){let t=this.renderer.getSize(new i);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;let n=this._width*this._pixelRatio,r=this._height*this._pixelRatio;this.renderTarget1.setSize(n,r),this.renderTarget2.setSize(n,r);for(let e=0;e<this.passes.length;e++)this.passes[e].setSize(n,r)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}},dt=class extends rt{constructor(e,t,n=null,r=null,i=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=n,this.clearColor=r,this.clearAlpha=i,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this.isRenderPass=!0,this._oldClearColor=new N}render(e,t,n){let r=e.autoClear;e.autoClear=!1;let i,a;this.overrideMaterial!==null&&(a=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(i=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==1&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:n),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(i),this.overrideMaterial!==null&&(this.scene.overrideMaterial=a),e.autoClear=r}},ft={name:`LuminosityHighPassShader`,uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new N(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`},pt=class e extends rt{constructor(e,n=1,r,a){super(),this.strength=n,this.radius=r,this.threshold=a,this.resolution=e===void 0?new i(256,256):new i(e.x,e.y),this.clearColor=new N(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let o=Math.round(this.resolution.x/2),s=Math.round(this.resolution.y/2);this.renderTargetBright=new de(o,s,{type:t,depthBuffer:!1}),this.renderTargetBright.texture.name=`UnrealBloomPass.bright`,this.renderTargetBright.texture.generateMipmaps=!1;for(let e=0;e<this.nMips;e++){let n=new de(o,s,{type:t,depthBuffer:!1});n.texture.name=`UnrealBloomPass.h`+e,n.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(n);let r=new de(o,s,{type:t,depthBuffer:!1});r.texture.name=`UnrealBloomPass.v`+e,r.texture.generateMipmaps=!1,this.renderTargetsVertical.push(r),o=Math.round(o/2),s=Math.round(s/2)}let c=ft;this.highPassUniforms=ae.clone(c.uniforms),this.highPassUniforms.luminosityThreshold.value=a,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new Xe({uniforms:this.highPassUniforms,vertexShader:c.vertexShader,fragmentShader:c.fragmentShader}),this.separableBlurMaterials=[];let l=[6,10,14,18,22];o=Math.round(this.resolution.x/2),s=Math.round(this.resolution.y/2);for(let e=0;e<this.nMips;e++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[e])),this.separableBlurMaterials[e].uniforms.invSize.value=new i(1/o,1/s),o=Math.round(o/2),s=Math.round(s/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=n,this.compositeMaterial.uniforms.bloomRadius.value=.1;let u=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=u,this.bloomTintColors=[new E(1,1,1),new E(1,1,1),new E(1,1,1),new E(1,1,1),new E(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=ae.clone(nt.uniforms),this.blendMaterial=new Xe({uniforms:this.copyUniforms,vertexShader:nt.vertexShader,fragmentShader:nt.fragmentShader,premultipliedAlpha:!0,blending:2,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new N,this._oldClearAlpha=1,this._basic=new qe,this._fsQuad=new ot(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let n=Math.round(e/2),r=Math.round(t/2);this.renderTargetBright.setSize(n,r);for(let e=0;e<this.nMips;e++)this.renderTargetsHorizontal[e].setSize(n,r),this.renderTargetsVertical[e].setSize(n,r),this.separableBlurMaterials[e].uniforms.invSize.value=new i(1/n,1/r),n=Math.round(n/2),r=Math.round(r/2)}render(t,n,r,i,a){t.getClearColor(this._oldClearColor),this._oldClearAlpha=t.getClearAlpha();let o=t.autoClear;t.autoClear=!1,t.setClearColor(this.clearColor,0),a&&t.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=r.texture,t.setRenderTarget(null),t.clear(),this._fsQuad.render(t)),this.highPassUniforms.tDiffuse.value=r.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,t.setRenderTarget(this.renderTargetBright),t.clear(),this._fsQuad.render(t);let s=this.renderTargetBright;for(let n=0;n<this.nMips;n++)this._fsQuad.material=this.separableBlurMaterials[n],this.separableBlurMaterials[n].uniforms.colorTexture.value=s.texture,this.separableBlurMaterials[n].uniforms.direction.value=e.BlurDirectionX,t.setRenderTarget(this.renderTargetsHorizontal[n]),t.clear(),this._fsQuad.render(t),this.separableBlurMaterials[n].uniforms.colorTexture.value=this.renderTargetsHorizontal[n].texture,this.separableBlurMaterials[n].uniforms.direction.value=e.BlurDirectionY,t.setRenderTarget(this.renderTargetsVertical[n]),t.clear(),this._fsQuad.render(t),s=this.renderTargetsVertical[n];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,t.setRenderTarget(this.renderTargetsHorizontal[0]),t.clear(),this._fsQuad.render(t),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,a&&t.state.buffers.stencil.setTest(!0),this.renderToScreen?(t.setRenderTarget(null),this._fsQuad.render(t)):(t.setRenderTarget(r),this._fsQuad.render(t)),t.setClearColor(this._oldClearColor,this._oldClearAlpha),t.autoClear=o}_getSeparableBlurMaterial(e){let t=[],n=e/3;for(let r=0;r<e;r++)t.push(.39894*Math.exp(-.5*r*r/(n*n))/n);let r=[],a=[];for(let n=1;n<e;n+=2){let i=t[n],o=n+1<e?t[n+1]:0,s=i+o;r.push((n*i+(n+1)*o)/s),a.push(s)}return new Xe({defines:{KERNEL_PAIRS:r.length},uniforms:{colorTexture:{value:null},invSize:{value:new i(.5,.5)},direction:{value:new i(.5,.5)},centerWeight:{value:t[0]},gaussianOffsets:{value:r},gaussianWeights:{value:a}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				#include <common>

				varying vec2 vUv;

				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float centerWeight;
				uniform float gaussianOffsets[KERNEL_PAIRS];
				uniform float gaussianWeights[KERNEL_PAIRS];

				void main() {

					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * centerWeight;

					for ( int i = 0; i < KERNEL_PAIRS; i ++ ) {

						vec2 uvOffset = direction * invSize * gaussianOffsets[ i ];
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += ( sample1 + sample2 ) * gaussianWeights[ i ];

					}

					gl_FragColor = vec4( diffuseSum, 1.0 );

				}`})}_getCompositeMaterial(e){return new Xe({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				varying vec2 vUv;

				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor( const in float factor ) {

					float mirrorFactor = 1.2 - factor;
					return mix( factor, mirrorFactor, bloomRadius );

				}

				void main() {

					// 3.0 for backwards compatibility with previous alpha-based intensity
					vec3 bloom = 3.0 * bloomStrength * (
						lerpBloomFactor( bloomFactors[ 0 ] ) * bloomTintColors[ 0 ] * texture2D( blurTexture1, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 1 ] ) * bloomTintColors[ 1 ] * texture2D( blurTexture2, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 2 ] ) * bloomTintColors[ 2 ] * texture2D( blurTexture3, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 3 ] ) * bloomTintColors[ 3 ] * texture2D( blurTexture4, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 4 ] ) * bloomTintColors[ 4 ] * texture2D( blurTexture5, vUv ).rgb
					);

					float bloomAlpha = max( bloom.r, max( bloom.g, bloom.b ) );
					gl_FragColor = vec4( bloom, bloomAlpha );

				}`})}};pt.BlurDirectionX=new i(1,0),pt.BlurDirectionY=new i(0,1);var mt={name:`FXAAShader`,uniforms:{tDiffuse:{value:null},resolution:{value:new i(1/1024,1/512)}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec2 resolution;
		varying vec2 vUv;

		#define EDGE_STEP_COUNT 6
		#define EDGE_GUESS 8.0
		#define EDGE_STEPS 1.0, 1.5, 2.0, 2.0, 2.0, 4.0
		const float edgeSteps[EDGE_STEP_COUNT] = float[EDGE_STEP_COUNT]( EDGE_STEPS );

		float _ContrastThreshold = 0.0312;
		float _RelativeThreshold = 0.063;
		float _SubpixelBlending = 1.0;

		vec4 Sample( sampler2D  tex2D, vec2 uv ) {

			return texture( tex2D, uv );

		}

		float SampleLuminance( sampler2D tex2D, vec2 uv ) {

			return dot( Sample( tex2D, uv ).rgb, vec3( 0.3, 0.59, 0.11 ) );

		}

		float SampleLuminance( sampler2D tex2D, vec2 texSize, vec2 uv, float uOffset, float vOffset ) {

			uv += texSize * vec2(uOffset, vOffset);
			return SampleLuminance(tex2D, uv);

		}

		struct LuminanceData {

			float m, n, e, s, w;
			float ne, nw, se, sw;
			float highest, lowest, contrast;

		};

		LuminanceData SampleLuminanceNeighborhood( sampler2D tex2D, vec2 texSize, vec2 uv ) {

			LuminanceData l;
			l.m = SampleLuminance( tex2D, uv );
			l.n = SampleLuminance( tex2D, texSize, uv,  0.0,  1.0 );
			l.e = SampleLuminance( tex2D, texSize, uv,  1.0,  0.0 );
			l.s = SampleLuminance( tex2D, texSize, uv,  0.0, -1.0 );
			l.w = SampleLuminance( tex2D, texSize, uv, -1.0,  0.0 );

			l.ne = SampleLuminance( tex2D, texSize, uv,  1.0,  1.0 );
			l.nw = SampleLuminance( tex2D, texSize, uv, -1.0,  1.0 );
			l.se = SampleLuminance( tex2D, texSize, uv,  1.0, -1.0 );
			l.sw = SampleLuminance( tex2D, texSize, uv, -1.0, -1.0 );

			l.highest = max( max( max( max( l.n, l.e ), l.s ), l.w ), l.m );
			l.lowest = min( min( min( min( l.n, l.e ), l.s ), l.w ), l.m );
			l.contrast = l.highest - l.lowest;
			return l;

		}

		bool ShouldSkipPixel( LuminanceData l ) {

			float threshold = max( _ContrastThreshold, _RelativeThreshold * l.highest );
			return l.contrast < threshold;

		}

		float DeterminePixelBlendFactor( LuminanceData l ) {

			float f = 2.0 * ( l.n + l.e + l.s + l.w );
			f += l.ne + l.nw + l.se + l.sw;
			f *= 1.0 / 12.0;
			f = abs( f - l.m );
			f = clamp( f / l.contrast, 0.0, 1.0 );

			float blendFactor = smoothstep( 0.0, 1.0, f );
			return blendFactor * blendFactor * _SubpixelBlending;

		}

		struct EdgeData {

			bool isHorizontal;
			float pixelStep;
			float oppositeLuminance, gradient;

		};

		EdgeData DetermineEdge( vec2 texSize, LuminanceData l ) {

			EdgeData e;
			float horizontal =
				abs( l.n + l.s - 2.0 * l.m ) * 2.0 +
				abs( l.ne + l.se - 2.0 * l.e ) +
				abs( l.nw + l.sw - 2.0 * l.w );
			float vertical =
				abs( l.e + l.w - 2.0 * l.m ) * 2.0 +
				abs( l.ne + l.nw - 2.0 * l.n ) +
				abs( l.se + l.sw - 2.0 * l.s );
			e.isHorizontal = horizontal >= vertical;

			float pLuminance = e.isHorizontal ? l.n : l.e;
			float nLuminance = e.isHorizontal ? l.s : l.w;
			float pGradient = abs( pLuminance - l.m );
			float nGradient = abs( nLuminance - l.m );

			e.pixelStep = e.isHorizontal ? texSize.y : texSize.x;

			if (pGradient < nGradient) {

				e.pixelStep = -e.pixelStep;
				e.oppositeLuminance = nLuminance;
				e.gradient = nGradient;

			} else {

				e.oppositeLuminance = pLuminance;
				e.gradient = pGradient;

			}

			return e;

		}

		float DetermineEdgeBlendFactor( sampler2D  tex2D, vec2 texSize, LuminanceData l, EdgeData e, vec2 uv ) {

			vec2 uvEdge = uv;
			vec2 edgeStep;
			if (e.isHorizontal) {

				uvEdge.y += e.pixelStep * 0.5;
				edgeStep = vec2( texSize.x, 0.0 );

			} else {

				uvEdge.x += e.pixelStep * 0.5;
				edgeStep = vec2( 0.0, texSize.y );

			}

			float edgeLuminance = ( l.m + e.oppositeLuminance ) * 0.5;
			float gradientThreshold = e.gradient * 0.25;

			vec2 puv = uvEdge + edgeStep * edgeSteps[0];
			float pLuminanceDelta = SampleLuminance( tex2D, puv ) - edgeLuminance;
			bool pAtEnd = abs( pLuminanceDelta ) >= gradientThreshold;

			for ( int i = 1; i < EDGE_STEP_COUNT && !pAtEnd; i++ ) {

				puv += edgeStep * edgeSteps[i];
				pLuminanceDelta = SampleLuminance( tex2D, puv ) - edgeLuminance;
				pAtEnd = abs( pLuminanceDelta ) >= gradientThreshold;

			}

			if ( !pAtEnd ) {

				puv += edgeStep * EDGE_GUESS;

			}

			vec2 nuv = uvEdge - edgeStep * edgeSteps[0];
			float nLuminanceDelta = SampleLuminance( tex2D, nuv ) - edgeLuminance;
			bool nAtEnd = abs( nLuminanceDelta ) >= gradientThreshold;

			for ( int i = 1; i < EDGE_STEP_COUNT && !nAtEnd; i++ ) {

				nuv -= edgeStep * edgeSteps[i];
				nLuminanceDelta = SampleLuminance( tex2D, nuv ) - edgeLuminance;
				nAtEnd = abs( nLuminanceDelta ) >= gradientThreshold;

			}

			if ( !nAtEnd ) {

				nuv -= edgeStep * EDGE_GUESS;

			}

			float pDistance, nDistance;
			if ( e.isHorizontal ) {

				pDistance = puv.x - uv.x;
				nDistance = uv.x - nuv.x;

			} else {

				pDistance = puv.y - uv.y;
				nDistance = uv.y - nuv.y;

			}

			float shortestDistance;
			bool deltaSign;
			if ( pDistance <= nDistance ) {

				shortestDistance = pDistance;
				deltaSign = pLuminanceDelta >= 0.0;

			} else {

				shortestDistance = nDistance;
				deltaSign = nLuminanceDelta >= 0.0;

			}

			if ( deltaSign == ( l.m - edgeLuminance >= 0.0 ) ) {

				return 0.0;

			}

			return 0.5 - shortestDistance / ( pDistance + nDistance );

		}

		vec4 ApplyFXAA( sampler2D  tex2D, vec2 texSize, vec2 uv ) {

			LuminanceData luminance = SampleLuminanceNeighborhood( tex2D, texSize, uv );
			if ( ShouldSkipPixel( luminance ) ) {

				return Sample( tex2D, uv );

			}

			float pixelBlend = DeterminePixelBlendFactor( luminance );
			EdgeData edge = DetermineEdge( texSize, luminance );
			float edgeBlend = DetermineEdgeBlendFactor( tex2D, texSize, luminance, edge, uv );
			float finalBlend = max( pixelBlend, edgeBlend );

			if (edge.isHorizontal) {

				uv.y += edge.pixelStep * finalBlend;

			} else {

				uv.x += edge.pixelStep * finalBlend;

			}

			return Sample( tex2D, uv );

		}

		void main() {

			gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv );

		}`},ht={uniforms:{tDiffuse:{value:null},uResolution:{value:new i(1600,1e3)},uTime:{value:0},uUnderwater:{value:0},uDepth:{value:0},uExposure:{value:1},uGrain:{value:.014},uVignette:{value:.28},uAberration:{value:.0012},uSaturation:{value:1.04},uWarp:{value:0},uFade:{value:1}},vertexShader:`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,fragmentShader:`
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uUnderwater;
    uniform float uDepth;
    uniform float uExposure;
    uniform float uGrain;
    uniform float uVignette;
    uniform float uAberration;
    uniform float uSaturation;
    uniform float uWarp;
    uniform float uFade;

    float hash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    vec3 aces(vec3 x) {
      const float a = 2.51;
      const float b = 0.03;
      const float c = 2.43;
      const float d = 0.59;
      const float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    vec3 lin2srgb(vec3 c) {
      return mix(12.92 * c, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    }

    void main() {
      vec2 uv = vUv;
      // slow underwater refraction warp (cinematic, extremely subtle)
      if (uUnderwater > 0.5) {
        uv += vec2(sin(uv.y * 18.0 + uTime * 0.61), cos(uv.x * 16.0 - uTime * 0.47)) * 0.00055 * uWarp;
      }
      vec2 centered = uv - 0.5;
      float r2 = dot(centered, centered);
      float ca = uAberration * (0.35 + r2 * 2.2);
      vec3 col;
      col.r = texture2D(tDiffuse, uv + centered * ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - centered * ca).b;

      col *= uExposure;

      // depth-dependent grade: warm above, cold below
      vec3 uw = vec3(0.72, 0.93, 1.06);
      vec3 tint = mix(vec3(1.0), uw, uUnderwater * 0.55);
      col *= tint;

      col = aces(col * 1.02);

      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      // gentle filmic contrast
      col = mix(vec3(0.008, 0.011, 0.013), vec3(1.0), pow(col, vec3(0.94)));
      col = mix(vec3(luma), col, uSaturation);

      // lift shadows toward deep cyan, highlights toward warm
      col += vec3(-0.002, 0.004, 0.009) * (1.0 - smoothstep(0.0, 0.35, luma)) * uUnderwater;
      col *= mix(vec3(1.0), vec3(1.025, 1.0, 0.965), smoothstep(0.5, 1.0, luma));

      // vignette
      float vig = 1.0 - uVignette * pow(r2 * 2.0, 1.45);
      col *= vig;

      // grain, stepped at 24 fps for a filmic feel
      float t = floor(uTime * 24.0) / 24.0;
      float g = hash(uv * uResolution + t * 137.0) - 0.5;
      col += g * uGrain * (0.55 + 0.45 * (1.0 - luma));

      col *= uFade;
      gl_FragColor = vec4(lin2srgb(clamp(col, 0.0, 1.0)), 1.0);
    }
  `},gt=class{composer;bloom;finalPass;fxaaPass;renderPass;pixelRatio=1;width=1600;height=1e3;quality;underwater=!1;depth=0;interior=!1;constructor(e,n,r,a){this.quality=a;let o=e.getSize(new i);this.width=o.x,this.height=o.y,this.pixelRatio=Math.min(window.devicePixelRatio||1,a.pixelRatio)*a.renderScale;let s=new de(Math.floor(this.width*this.pixelRatio),Math.floor(this.height*this.pixelRatio),{type:t,depthBuffer:!0,stencilBuffer:!1,samples:0});this.composer=new ut(e,s),this.composer.setPixelRatio(this.pixelRatio),this.composer.setSize(this.width,this.height),this.renderPass=new dt(n,r),this.composer.addPass(this.renderPass),this.bloom=new pt(new i(this.width,this.height),.18,.5,1.5),this.bloom.enabled=a.bloom,this.composer.addPass(this.bloom),this.finalPass=new st(ht),this.finalPass.renderToScreen=!1,this.composer.addPass(this.finalPass),this.fxaaPass=new st(mt),this.fxaaPass.material.uniforms.resolution.value.set(1/(this.width*this.pixelRatio),1/(this.height*this.pixelRatio)),this.fxaaPass.renderToScreen=!0,this.composer.addPass(this.fxaaPass),this.setQuality(a)}setSize(e,t){this.width=e,this.height=t,this.applyPixelRatio()}setQuality(e){this.quality=e,this.pixelRatio=Math.min(window.devicePixelRatio||1,e.pixelRatio)*e.renderScale,this.bloom.enabled=e.bloom,this.bloom.strength=e.tier===`cinematic`?.24:.18,this.bloom.radius=.5,this.bloom.threshold=1.5;let t=this.finalPass.material.uniforms;t.uGrain.value=e.tier===`battery`?.01:.014,t.uVignette.value=e.tier===`battery`?.2:.28,t.uAberration.value=e.tier===`battery`?4e-4:.0011,this.applyPixelRatio()}setUnderwater(e,t){this.underwater=e,this.depth=t,this.applyLook(this.interior)}setInterior(e){this.interior!==e&&(this.interior=e,this.applyLook(e))}applyLook(e){let t=this.finalPass.material.uniforms,n=this.underwater;t.uUnderwater.value=n?e?.16:1:0,t.uDepth.value=this.depth,t.uWarp.value=n&&!e?1:0,t.uExposure.value=e?.97:n?1.05:.92,t.uVignette.value=e?.34:n?.38:.3}setTime(e){this.finalPass.material.uniforms.uTime.value=e}setFade(e){this.finalPass.material.uniforms.uFade.value=e}applyPixelRatio(){let e=this.pixelRatio;this.composer.setPixelRatio(e),this.composer.setSize(this.width,this.height),this.finalPass.material.uniforms.uResolution.value.set(this.width*e,this.height*e),this.fxaaPass.material.uniforms.resolution.value.set(1/(this.width*e),1/(this.height*e))}render(e){this.composer.render(e)}},_t=class{renderer;scene;camera;post;quality;container;width=1280;height=800;constructor(e,t){this.container=e,this.quality=t;let n=document.createElement(`canvas`);n.id=`viewport`,e.appendChild(n),this.renderer=new Ue({canvas:n,antialias:!1,powerPreference:`high-performance`,stencil:!1,depth:!0,alpha:!1,preserveDrawingBuffer:!1}),this.renderer.outputColorSpace=se,this.renderer.toneMapping=0,this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=1,this.renderer.info.autoReset=!1,this.renderer.setClearColor(`#05080a`,1),this.width=Math.max(1,e.clientWidth),this.height=Math.max(1,e.clientHeight);let r=Math.min(window.devicePixelRatio||1,t.pixelRatio)*t.renderScale;this.renderer.setPixelRatio(r),this.renderer.setSize(this.width,this.height,!1),this.scene=new o,this.camera=new Te(52,this.width/this.height,.08,7e3),this.camera.position.set(30,10,-80),this.post=new gt(this.renderer,this.scene,this.camera,t),window.addEventListener(`resize`,this.onResize),this.onResize()}onResize=()=>{this.width=Math.max(1,this.container.clientWidth),this.height=Math.max(1,this.container.clientHeight);let e=Math.min(window.devicePixelRatio||1,this.quality.pixelRatio)*this.quality.renderScale;this.renderer.setPixelRatio(e),this.renderer.setSize(this.width,this.height,!1),this.camera.aspect=this.width/this.height,this.camera.updateProjectionMatrix(),this.post.setSize(this.width,this.height)};applyQuality(e){this.quality=e;let t=Math.min(window.devicePixelRatio||1,e.pixelRatio)*e.renderScale;this.renderer.setPixelRatio(t),this.renderer.setSize(this.width,this.height,!1),this.post.setQuality(e),this.onResize()}setUnderwater(e,t){this.post.setUnderwater(e,t)}render(e){this.renderer.info.reset(),this.post.render(e)}get fpsHeight(){return this.height}dispose(){window.removeEventListener(`resize`,this.onResize),this.renderer.dispose()}},vt=class{held=new Set;edges=new Set;mouseDX=0;mouseDY=0;wheel=0;locked=!1;el;opts;enabled=!0;mouseSensitivity=.0022;constructor(e,t={}){this.el=e,this.opts=t,window.addEventListener(`keydown`,this.onKeyDown,{passive:!1}),window.addEventListener(`keyup`,this.onKeyUp),window.addEventListener(`blur`,this.onBlur),this.el.addEventListener(`mousedown`,this.onMouseDown),document.addEventListener(`mousemove`,this.onMouseMove),this.el.addEventListener(`wheel`,this.onWheel,{passive:!1}),this.el.addEventListener(`contextmenu`,e=>e.preventDefault()),document.addEventListener(`pointerlockchange`,this.onPointerLockChange)}setEnabled(e){this.enabled=e,e||this.held.clear()}onKeyDown=e=>{if(!this.enabled)return;let t=e.target?.tagName;t!==`INPUT`&&t!==`TEXTAREA`&&t!==`SELECT`&&([`Space`,`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`,`Tab`].includes(e.code)&&e.preventDefault(),this.held.has(e.code)||this.edges.add(e.code),this.held.add(e.code))};onKeyUp=e=>{this.held.delete(e.code)};onBlur=()=>{this.held.clear(),this.edges.clear()};onMouseDown=()=>{this.enabled&&!this.locked&&this.requestLock()};onMouseMove=e=>{this.locked&&(this.mouseDX+=e.movementX*this.mouseSensitivity,this.mouseDY+=e.movementY*this.mouseSensitivity)};onWheel=e=>{this.enabled&&(e.preventDefault(),this.wheel+=Math.sign(e.deltaY))};onPointerLockChange=()=>{this.locked=document.pointerLockElement===this.el,this.opts.onLockChange?.(this.locked)};requestLock(){this.locked||this.el.requestPointerLock?.()}releaseLock(){document.pointerLockElement&&document.exitPointerLock()}down(e){return this.held.has(e)}pressed(e){return this.edges.has(e)}consumePressed(e){let t=this.edges.has(e);return this.edges.delete(e),t}key(e){return this.held.has(e)?`down`:`up`}endFrame(){this.edges.clear(),this.mouseDX=0,this.mouseDY=0,this.wheel=0}dispose(){window.removeEventListener(`keydown`,this.onKeyDown),window.removeEventListener(`keyup`,this.onKeyUp),window.removeEventListener(`blur`,this.onBlur),document.removeEventListener(`mousemove`,this.onMouseMove),document.removeEventListener(`pointerlockchange`,this.onPointerLockChange)}},yt={cinematic:{pixelRatio:1.5,lifeDistance:180,scatterDistance:200,maxParticles:32e3,godRays:!0,bloom:!0,bloomMips:5,shadows:!0,shadowSize:2048,caustics:!0,volumetricLights:!0},high:{pixelRatio:1,lifeDistance:130,scatterDistance:160,maxParticles:24e3,godRays:!0,bloom:!0,bloomMips:5,shadows:!0,shadowSize:2048,caustics:!0,volumetricLights:!0},balanced:{pixelRatio:.9,lifeDistance:105,scatterDistance:130,maxParticles:16e3,godRays:!1,bloom:!0,bloomMips:4,shadows:!0,shadowSize:1536,caustics:!0,volumetricLights:!1},battery:{pixelRatio:.8,lifeDistance:80,scatterDistance:100,maxParticles:9e3,godRays:!1,bloom:!0,bloomMips:3,shadows:!1,shadowSize:1024,caustics:!1,volumetricLights:!1}};function bt(e,t=1){return{tier:e,renderScale:t,...yt[e]}}var xt=class{settings;frameTimes=[];goodFrames=0;badFrames=0;warmup=120;locked=!1;onChange=null;constructor(e=`high`){this.settings=bt(e)}setTier(e){let t=this.settings.renderScale;this.settings={...bt(e),renderScale:t},this.onChange?.(this.settings)}setRenderScale(e){this.settings.renderScale=Math.min(1,Math.max(.6,e)),this.onChange?.(this.settings)}lock(){this.locked=!0}sample(e){if(this.locked)return;if(e>80){this.frameTimes.length=0,this.badFrames=0,this.goodFrames=0;return}if(this.warmup>0){this.warmup--;return}if(this.frameTimes.push(e),this.frameTimes.length>120&&this.frameTimes.shift(),this.frameTimes.length<90)return;let t=[...this.frameTimes].sort((e,t)=>e-t),n=t[Math.floor(t.length*.95)],r=this.frameTimes.reduce((e,t)=>e+t,0)/this.frameTimes.length;r>17||n>20.5?(this.badFrames+=1,this.goodFrames=0):r<15.9&&n<18?(this.goodFrames+=1,this.badFrames=0):(this.goodFrames=0,this.badFrames=0),this.badFrames>30&&this.settings.renderScale>.6?(this.setRenderScale(this.settings.renderScale-.04),this.badFrames=0,this.frameTimes.length=0):this.goodFrames>300&&this.settings.renderScale<1&&(this.setRenderScale(this.settings.renderScale+.02),this.goodFrames=0,this.frameTimes.length=0)}},St=new E(-.42,.19,-.88).normalize();Math.asin(St.y)*(180/Math.PI);function Ct(){return{uTime:{value:0},uSunDir:{value:St.clone()},uSunColor:{value:new N(`#ffd2a0`).multiplyScalar(2.35)},uSkyZenith:{value:new N(`#264863`)},uSkyHorizon:{value:new N(`#cfa07c`)},uWaterDeep:{value:new N(`#03141c`)},uWaterShallow:{value:new N(`#17636a`)},uWaterAbsorb:{value:new E(.09,.03,.019)},uScatter:{value:new N(`#165763`)},uFogDensity:{value:.017},uCaustic:{value:1},uUnderwater:{value:0},uCameraDepth:{value:0},uSubPos:{value:new E(0,0,0)},uSubVel:{value:new E(0,0,0)},uSubForward:{value:new E(0,0,1)},uSubThrottle:{value:0},uLightPool:{value:null},uSeaState:{value:.78},uWaveTime:{value:0}}}var wt=Ct(),Tt=`
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uWaterDeep;
  uniform vec3 uWaterShallow;
  uniform vec3 uWaterAbsorb;
  uniform vec3 uScatter;
  uniform float uFogDensity;
  uniform float uCaustic;
  uniform float uTime;
  uniform float uUnderwater;
  uniform float uCameraDepth;
  uniform float uSeaState;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = rot * p * 2.03 + 17.1;
      a *= 0.5;
    }
    return v;
  }

  vec3 skyTint(vec3 dir) {
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    return mix(vec3(0.012, 0.028, 0.036), uScatter * 0.55, pow(h, 3.0));
  }

  // Per-channel extinction + depth graded scatter. Shared by every material
  // so silhouettes fade identically. dist in metres.
  vec3 waterFog(vec3 color, float dist, vec3 worldPos) {
    if (uUnderwater < 0.5) return color;
    float d = max(uCameraDepth, 0.0);
    vec3 sigma = uWaterAbsorb * (0.85 + 0.45 * exp(-d / 55.0));
    vec3 trans = exp(-sigma * dist * (0.75 + uFogDensity * 12.0));
    float scatterAmount = 1.0 - exp(-dist * mix(0.006, 0.016, clamp(d / 450.0, 0.0, 1.0)));
    // Keep the far colour close to the clear colour the renderer uses when
    // underwater (see main.ts): a pale scatter turns every distance milky.
    vec3 scatterCol = mix(uScatter * 0.52, uWaterDeep * 0.95, clamp(d / 300.0, 0.0, 1.0));
    // in-scattered sunlight is blue-green, not warm: red is absorbed first
    scatterCol += uScatter * 0.2 * exp(-d / 60.0);
    return color * trans + scatterCol * scatterAmount;
  }

  vec3 caustic(vec2 p, float t) {
    vec2 q = p * 0.52;
    float a = fbm(q + vec2(t * 0.07, t * 0.04));
    float b = fbm(q * 1.7 - vec2(t * 0.05, t * 0.08));
    float c = 1.0 - abs(a - b) * 3.2;
    c = pow(max(c, 0.0), 6.5);
    float d = 1.0 - abs(fbm(q * 0.63 + vec2(-t * 0.03, t * 0.06)) - fbm(q * 2.1 + vec2(t * 0.04)));
    d = pow(max(d, 0.0), 10.0);
    return vec3(max(c, d));
  }

  float causticIntensity(float depth) {
    return exp(-max(depth, 0.0) / 26.0) * uCaustic;
  }
`,Et=class{mesh;material;envMap=null;constructor(e){this.material=new Xe({side:1,depthWrite:!1,fog:!1,uniforms:{uTime:e.uTime,uSunDir:e.uSunDir,uSunColor:e.uSunColor,uSkyZenith:e.uSkyZenith,uSkyHorizon:e.uSkyHorizon},vertexShader:`
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        precision highp float;
        varying vec3 vDir;
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyZenith;
        uniform vec3 uSkyHorizon;

        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash12(i), b = hash12(i + vec2(1,0)), c = hash12(i + vec2(0,1)), d = hash12(i + vec2(1,1));
          return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; }
          return v;
        }

        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -0.08, 1.0);
          float sunDot = max(dot(d, uSunDir), 0.0);
          float upward = max(h, 0.0);

          // Deep blue overhead with a warm band that stays close to the
          // horizon instead of washing the whole dome beige.
          float t = smoothstep(0.0, 0.42, upward);
          vec3 col = mix(uSkyHorizon, uSkyZenith, pow(t, 0.6));
          float warmBand = exp(-upward * 34.0);
          vec3 bandCol = mix(uSkyHorizon * 0.92, uSunColor * 0.42, pow(sunDot, 5.0) * 0.55);
          col = mix(col, bandCol, warmBand * 0.85);

          // Tight sun glow above the horizon haze.
          col += uSunColor * (0.018 * pow(sunDot, 8.0) + 0.22 * pow(sunDot, 300.0));
          float disc = smoothstep(0.99972, 0.99994, sunDot);
          col += uSunColor * disc * 8.0;

          // cirrus: project direction onto a cloud plane
          if (d.y > 0.012) {
            vec2 cp = d.xz / (d.y + 0.06) * 0.9;
            float c1 = fbm(cp * 1.25 + vec2(uTime * 0.0032, 0.0));
            float c2 = fbm(cp * 2.7 - vec2(uTime * 0.0018, uTime * 0.0009));
            float cloud = smoothstep(0.54, 0.80, c1 * 0.72 + c2 * 0.42);
            cloud *= smoothstep(0.012, 0.14, d.y) * (1.0 - smoothstep(0.55, 0.98, d.y) * 0.35);
            vec3 cloudCol = mix(uSkyHorizon * 0.66, uSunColor * 0.34, pow(sunDot, 3.0) * 0.5 + 0.08);
            col = mix(col, cloudCol, cloud * 0.46);
          }

          // below horizon fades to a deep sea tone (the ocean covers it anyway)
          col = mix(vec3(0.012, 0.024, 0.03), col, smoothstep(-0.08, 0.03, d.y));

          gl_FragColor = vec4(col, 1.0);
        }
      `}),this.mesh=new O(new n(4e3,64,32),this.material),this.mesh.frustumCulled=!1,this.mesh.renderOrder=-1e3,this.mesh.name=`SkyDome`}bakeEnvironment(e){let t=new Re(e);t.compileEquirectangularShader();let r=new o,i=new O(new n(50,32,16),this.material.clone());i.material.side=1,i.material.depthWrite=!1,i.material.uniforms.uTime.value=0,r.add(i);let a=t.fromScene(r,.02,.1,200);return this.envMap=a.texture,t.dispose(),i.geometry.dispose(),i.material.dispose(),a.texture}update(e){this.mesh.position.copy(e.position)}};function Dt(e,t,n){let r=[0,0,0],i=[],a=.7;for(let i=1;i<=t;i++){let o=i/t,s=a+(e-a)*o**2;for(let e=0;e<n;e++){let t=e/n*Math.PI*2;r.push(Math.cos(t)*s,0,Math.sin(t)*s)}}for(let e=0;e<n;e++){let t=(e+1)%n;i.push(0,1+e,1+t)}for(let e=1;e<t;e++){let t=1+(e-1)*n,r=1+e*n;for(let e=0;e<n;e++){let a=(e+1)%n,o=t+e,s=t+a,c=r+e,l=r+a;i.push(o,c,s,s,c,l)}}let o=new D;return o.setAttribute(`position`,new l(r,3)),o.setIndex(i),o}var Ot=class{group=new k;mesh;material;horizon;backdrop;backdropMaterial;uniforms;constructor(e,t={}){this.uniforms=e;let r=t.radius??3600,i=Dt(r,t.rings??150,t.segments??220);this.material=new Xe({side:2,transparent:!1,depthWrite:!0,uniforms:{uTime:e.uTime,uSunDir:e.uSunDir,uSunColor:e.uSunColor,uSkyZenith:e.uSkyZenith,uSkyHorizon:e.uSkyHorizon,uWaterDeep:e.uWaterDeep,uWaterShallow:e.uWaterShallow,uWaterAbsorb:e.uWaterAbsorb,uScatter:e.uScatter,uFogDensity:e.uFogDensity,uCaustic:e.uCaustic,uUnderwater:e.uUnderwater,uCameraDepth:e.uCameraDepth,uSeaState:e.uSeaState,uSubPos:e.uSubPos,uSubVel:e.uSubVel,uSubForward:e.uSubForward,uSubThrottle:e.uSubThrottle},vertexShader:`
        precision highp float;
        uniform float uTime;
        uniform float uSeaState;
        varying vec3 vWorldPos;
        varying vec3 vNormalW;
        varying float vHeight;
        varying float vFoam;
        varying float vDist;

        const int NW = 7;
        // angle, wavelength, amplitude, steepness
        const vec4 WAVES[NW] = vec4[NW](
          vec4( 0.18, 63.0, 0.300, 0.35),
          vec4( 1.02, 41.0, 0.220, 0.42),
          vec4(-0.55, 27.0, 0.160, 0.46),
          vec4( 2.30, 17.5, 0.100, 0.50),
          vec4(-1.85, 11.0, 0.065, 0.55),
          vec4( 0.62,  7.0, 0.040, 0.58),
          vec4( 2.90,  4.3, 0.025, 0.60)
        );

        float waveHeight(vec2 p, float t) {
          float h = 0.0;
          for (int i = 0; i < NW; i++) {
            vec4 w = WAVES[i];
            float k = 6.2831853 / w.y;
            float c = sqrt(9.81 / k);
            vec2 d = vec2(cos(w.x), sin(w.x));
            float phase = k * dot(d, p) - c * k * t;
            h += w.z * uSeaState * sin(phase);
          }
          return h;
        }

        void main() {
          vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
          float t = uTime;
          float h = 0.0;
          vec2 disp = vec2(0.0);
          float jac = 0.0;
          float hx = 0.0;
          float hz = 0.0;
          const float eps = 0.55;
          for (int i = 0; i < NW; i++) {
            vec4 w = WAVES[i];
            float k = 6.2831853 / w.y;
            float c = sqrt(9.81 / k);
            vec2 d = vec2(cos(w.x), sin(w.x));
            float amp = w.z * uSeaState;
            float phase = k * dot(d, wp.xz) - c * k * t + float(i) * 0.73;
            h += amp * sin(phase);
            disp += d * (w.w * amp * cos(phase));
            jac += w.w * k * amp * sin(phase);
            hx += amp * k * d.x * cos(phase);
            hz += amp * k * d.y * cos(phase);
          }
          vec3 displaced = wp;
          displaced.y += h;
          displaced.xz += disp * 0.55;
          // analytic-ish normal from height gradient
          vec3 N = normalize(vec3(-hx * 1.25, 1.0, -hz * 1.25));
          vWorldPos = displaced;
          vNormalW = N;
          vHeight = h;
          vFoam = smoothstep(1.05, 2.05, jac) * (0.35 + 0.5 * smoothstep(0.55, 1.25, uSeaState));
          vDist = length(cameraPosition - displaced);
          vec4 mv = viewMatrix * vec4(displaced, 1.0);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        precision highp float;
        ${Tt}
        uniform vec3 uSkyZenith;
        uniform vec3 uSkyHorizon;
        uniform vec3 uSubPos;
        uniform vec3 uSubVel;
        uniform vec3 uSubForward;
        uniform float uSubThrottle;
        varying vec3 vWorldPos;
        varying vec3 vNormalW;
        varying float vHeight;
        varying float vFoam;
        varying float vDist;

        vec3 skyReflect(vec3 dir) {
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 c = mix(uSkyHorizon, uSkyZenith, pow(h, 0.5));
          // The sea's mirror is a touch cooler than the sky it samples: a
          // straight copy of the peach horizon turns the whole bay sepia.
          c = mix(c, c * vec3(0.88, 0.96, 1.10), smoothstep(0.0, 0.30, h));
          float s = max(dot(dir, uSunDir), 0.0);
          c += uSunColor * (0.018 * pow(s, 8.0) + 0.32 * pow(s, 420.0));
          return c;
        }

        void main() {
          vec3 wp = vWorldPos;
          vec3 toCam = cameraPosition - wp;
          vec3 V = normalize(toCam);
          float dist = length(toCam);

          // Detail normal: sample a metre-scale wind-ripple height field and
          // convert its screen-space derivatives back into a world-space
          // gradient. This stays resolution independent (it flattens instead
          // of shimmering as the pixel footprint grows with distance).
          vec2 p = wp.xz;
          float hDetail = 0.085 * fbm(p * 0.30 + vec2(uTime * 0.028, uTime * 0.013))
                        + 0.028 * fbm(p * 1.15 - vec2(uTime * 0.019, uTime * 0.041));
          vec2 ddx = dFdx(wp.xz);
          vec2 ddy = dFdy(wp.xz);
          float det = ddx.x * ddy.y - ddx.y * ddy.x;
          vec2 grad = vec2(0.0);
          if (abs(det) > 1e-7) {
            float dhx = dFdx(hDetail);
            float dhy = dFdy(hDetail);
            grad = vec2(
              (ddy.y * dhx - ddx.y * dhy) / det,
              (-ddy.x * dhx + ddx.x * dhy) / det
            );
          }
          float detailFade = exp(-dist / 420.0);
          vec3 N = normalize(vNormalW + vec3(-grad.x, 0.0, -grad.y) * (2.6 * detailFade));
          vec3 Nup = normalize(vNormalW);

          float speed = length(uSubVel.xz);
          float speedFactor = smoothstep(0.25, 1.8, speed) * clamp(uSubThrottle + 0.2, 0.0, 1.0);
          vec2 boat = uSubPos.xz;
          vec2 dir = normalize(uSubVel.xz + vec2(0.0001, 0.0));
          vec2 perpendicular = vec2(-dir.y, dir.x);
          vec2 rel = wp.xz - boat;
          float behind = -dot(rel, dir);
          float lateral = dot(rel, perpendicular);

          // wake: turbulent centre line + Kelvin arms + hull ring
          float width = 2.2 + max(behind, 0.0) * 0.16;
          float centre = exp(-pow(abs(lateral) / width, 2.0)) * smoothstep(-4.0, 9.0, behind) * exp(-max(behind, 0.0) / 68.0);
          float armDist = abs(abs(lateral) - (2.2 + max(behind, 0.0) * 0.28));
          float arm = exp(-pow(armDist / 2.1, 2.0)) * smoothstep(4.0, 22.0, behind) * exp(-max(behind, 0.0) / 50.0);
          float hullRing = exp(-pow(length(rel - uSubForward.xz * 4.0) - 5.2, 2.0) / 5.0) * smoothstep(0.1, 1.2, speed);
          float wake = (centre * 0.85 + arm * 0.45 + hullRing * 0.6) * speedFactor;

          float foamNoise = fbm(wp.xz * 0.55 + vec2(uTime * 0.04, -uTime * 0.02));
          float foamNoise2 = fbm(wp.xz * 2.4 - vec2(uTime * 0.07, uTime * 0.03));
          float foam = clamp(vFoam * (0.35 + 0.9 * foamNoise2), 0.0, 1.0);
          foam = max(foam, wake * smoothstep(0.35, 0.8, foamNoise + foamNoise2 * 0.4));

          vec3 foamCol = vec3(0.78, 0.83, 0.82) * (0.55 + 0.65 * max(dot(N, uSunDir), 0.0));

          if (uUnderwater < 0.5) {
            float NdV = clamp(dot(N, V), 0.0, 1.0);
            float fres = 0.02 + 0.98 * pow(1.0 - NdV, 5.0);
            vec3 R = reflect(-V, N);
            R.y = abs(R.y);
            vec3 refl = skyReflect(R);

            float crest = clamp(vHeight * 0.32 + 0.5, 0.0, 1.0);
            // Dawn water is nearly black between the crests; only the highest
            // faces pick up the shallow teal.
            vec3 deep = mix(uWaterDeep * 0.92, uWaterShallow * 0.5, 0.10 + 0.42 * crest * crest);
            float sss = pow(crest, 3.0) * pow(max(dot(V, -uSunDir), 0.0), 2.0);
            deep += uWaterShallow * sss * 0.5;

            // A mirror at grazing angles would erase the sea entirely and
            // leave a flat peach sheet. Keep a share of the body colour in
            // the mix so the surface reads as water all the way out.
            float reflShare = min(fres * 0.88, 0.72);
            vec3 body = mix(deep, refl, reflShare);

            vec3 H = normalize(V + uSunDir);
            float NdH = max(dot(N, H), 0.0);
            float glint = pow(NdH, 1400.0) * 7.0 + pow(NdH, 120.0) * 0.30;
            glint *= 0.45 + 0.85 * foamNoise;
            vec3 spec = uSunColor * glint;

            vec3 col = body + spec;
            col = mix(col, foamCol, foam * 0.92);

            // A narrow, slightly cool haze band at the geometric horizon; the
            // bright sky lives above it, not inside the sea.
            float haze = 1.0 - exp(-dist * 0.00024);
            vec3 farSea = mix(uWaterDeep * 2.4, uSkyHorizon * 0.34, 0.52);
            farSea = mix(farSea, uScatter * 0.30, 0.28);
            col = mix(col, farSea, haze);
            gl_FragColor = vec4(col, 1.0);
          } else {
            // Underside: Snell's window and total internal reflection.
            // A wave crest seen from below is not a cloud: outside the ~48.6
            // degree window the surface mirrors the dim water column, and
            // anything far enough away dissolves into the seabed's haze.
            float depth = max(uCameraDepth, 0.0);
            vec3 I = normalize(wp - cameraPosition);
            float cosI = clamp(dot(I, Nup), 0.0, 1.0);
            float window = smoothstep(0.60, 0.78, cosI);
            window *= mix(1.0, 0.4, smoothstep(8.0, 120.0, depth));

            vec3 T = refract(I, -Nup, 1.333);
            vec3 through = skyReflect(normalize(vec3(T.x, max(T.y, 0.14), T.z)));
            // A tight sun spot through the window, not a broad band.
            through += uSunColor * 0.18 * pow(max(dot(normalize(T), uSunDir), 0.0), 160.0);
            // Light entering from above is attenuated on its way down.
            through *= exp(-depth * vec3(0.03, 0.012, 0.008));

            // TIR mirrors the water column: mostly the deep colour with the
            // faintest scatter modulation so it still feels alive.
            vec3 R = reflect(I, Nup);
            float scatter = clamp(R.y * 0.5 + 0.5, 0.0, 1.0);
            vec3 tir = mix(uWaterDeep * 0.5, uScatter * 0.2, scatter * 0.45);
            tir += uScatter * 0.03 * (0.5 + 0.5 * sin(wp.x * 0.21 + uTime * 0.35) * sin(wp.z * 0.17 - uTime * 0.27));

            vec3 col = mix(tir, through, window);
            // Foam only survives the first few metres below the surface.
            float foamBelow = foam * exp(-depth / 7.0) * 0.25;
            col = mix(col, uWaterShallow * 0.55 + foamCol * 0.12, foamBelow);

            // At grazing angles the surface is hundreds of metres away and the
            // water between is opaque: fade the ceiling into the same scatter
            // colour the fog uses everywhere else.
            vec3 scatterCol = mix(uScatter * 0.52, uWaterDeep * 0.95, clamp(depth / 300.0, 0.0, 1.0));
            float fogAmt = 1.0 - exp(-dist * mix(0.006, 0.016, clamp(depth / 450.0, 0.0, 1.0)));
            col = mix(col, scatterCol, fogAmt);
            gl_FragColor = vec4(col, 1.0);
          }
        }
      `}),this.mesh=new O(i,this.material),this.mesh.frustumCulled=!1,this.mesh.renderOrder=5,this.mesh.name=`Ocean`,this.group.add(this.mesh);let a=new Ze(r-90,24e3,96,1);a.rotateX(-Math.PI/2);let o=new Xe({side:2,depthWrite:!1,fog:!1,uniforms:{uSkyHorizon:e.uSkyHorizon,uSkyZenith:e.uSkyZenith,uSunDir:e.uSunDir,uSunColor:e.uSunColor,uWaterDeep:e.uWaterDeep,uScatter:e.uScatter},vertexShader:`
        varying vec3 vW;
        void main() {
          vW = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }
      `,fragmentShader:`
        varying vec3 vW;
        uniform vec3 uSkyHorizon;
        uniform vec3 uSkyZenith;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uWaterDeep;
        uniform vec3 uScatter;
        void main() {
          // Same far-water tone as the ocean shader's horizon haze, so the
          // ring disappears into the surface instead of banding above it.
          vec3 farSea = mix(uWaterDeep * 2.4, uSkyHorizon * 0.34, 0.52);
          farSea = mix(farSea, uScatter * 0.30, 0.28);
          vec3 V = normalize(vW - cameraPosition);
          float s = max(dot(normalize(vec3(V.x, -V.y * 4.0, V.z)), uSunDir), 0.0);
          farSea += uSunColor * pow(s, 40.0) * 0.02;
          gl_FragColor = vec4(farSea, 1.0);
        }
      `});this.horizon=new O(a,o),this.horizon.position.y=-.55,this.horizon.frustumCulled=!1,this.horizon.renderOrder=4,this.group.add(this.horizon);let s=new n(5200,24,16);s.scale(-1,1,1),this.backdropMaterial=new Xe({side:0,depthWrite:!1,depthTest:!1,fog:!1,uniforms:{uColor:{value:new N(0,0,0)},uTime:e.uTime},vertexShader:`
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform vec3 uColor;
        uniform float uTime;
        varying vec3 vDir;
        void main() {
          // A whisper of large-scale variation stops the water reading as a
          // flat fill while staying close enough to the fog colour to vanish.
          float n = sin(vDir.x * 8.0 + uTime * 0.03)
                  * sin(vDir.y * 6.0 - uTime * 0.02)
                  * sin(vDir.z * 7.0 + uTime * 0.035);
          gl_FragColor = vec4(uColor * (0.97 + 0.07 * n), 1.0);
        }
      `}),this.backdrop=new O(s,this.backdropMaterial),this.backdrop.name=`WaterBackdrop`,this.backdrop.renderOrder=-100,this.backdrop.frustumCulled=!1,this.backdrop.visible=!1,this.group.add(this.backdrop)}update(e){this.mesh.position.x=e.position.x,this.mesh.position.z=e.position.z,this.horizon.position.x=e.position.x,this.horizon.position.z=e.position.z,this.backdrop.position.copy(e.position)}setQuality(e){}},kt=[[.18,96,.72,.42],[.62,58,.48,.45],[-.34,37,.33,.5],[1.05,24,.22,.54],[-.82,15.5,.14,.58],[.35,9.4,.075,.6],[-1.3,5.8,.04,.62]];function At(e,t,n,r=1){let i=0;for(let a=0;a<kt.length;a++){let[o,s,c]=kt[a],l=Math.PI*2/s,u=Math.sqrt(9.81/l),d=Math.cos(o),f=Math.sin(o),p=l*(d*e+f*t)-u*l*n+a*.73;i+=c*r*Math.sin(p)}return i}function jt(e,t,n,r=1){let i=.6,a=At(e,t,n,r);return[(At(e+i,t,n,r)-a)/i,(At(e,t+i,n,r)-a)/i]}var Mt=St.clone().negate().setY(.62).normalize(),Nt=new E(-.3,1,-.42).normalize(),Pt=class{sun;fill;hemi;ambient;target=new Fe;uniforms;interior=!1;setInterior(e){this.interior=e}constructor(e,t,n){this.uniforms=t,this.sun=new oe(`#ffd7a0`,3.1),this.sun.castShadow=!0,this.sun.shadow.mapSize.set(2048,2048),this.sun.shadow.camera.near=1,this.sun.shadow.camera.far=260,this.sun.shadow.camera.left=-46,this.sun.shadow.camera.right=46,this.sun.shadow.camera.top=46,this.sun.shadow.camera.bottom=-46,this.sun.shadow.bias=-4e-4,this.sun.shadow.normalBias=.035,this.sun.shadow.radius=3,this.target.position.set(0,0,0),e.add(this.sun,this.target,this.sun.target),this.sun.target=this.target,this.fill=new oe(`#9db6c4`,.52),this.fill.castShadow=!1,this.fill.position.set(42,19,88),this.fill.target=this.target,e.add(this.fill),this.hemi=new Me(`#a7c6d4`,`#172023`,.55),e.add(this.hemi),this.ambient=new ve(`#5f7f8a`,.18),e.add(this.ambient),n&&(e.environment=n),e.environmentIntensity=.75}update(e,t,n){if(this.target.position.copy(e),this.sun.position.copy(e).addScaledVector(St,150),this.sun.target.updateMatrixWorld(),this.fill.position.copy(e).addScaledVector(Mt,120),this.fill.target.updateMatrixWorld(),t){let t=Math.max(0,-e.y),n=Math.exp(-t/260);this.sun.intensity=1+1.1*n,this.sun.color.setRGB(.42,.68,.78),this.sun.castShadow=!1,this.hemi.color.setRGB(.1,.28,.34),this.hemi.groundColor.setRGB(.008,.022,.026),this.hemi.intensity=.8+.35*n,this.ambient.intensity=.26,this.ambient.color.setRGB(.14,.27,.31),this.fill.intensity=.85+.25*n,this.fill.color.setRGB(.42,.62,.68)}else this.sun.intensity=3.15,this.sun.color.setRGB(1,.84,.63),this.sun.castShadow=!0,this.hemi.color.setRGB(.5,.72,.83),this.hemi.groundColor.setRGB(.05,.075,.08),this.hemi.intensity=.62,this.ambient.intensity=.16,this.ambient.color.setRGB(.45,.58,.62),this.fill.intensity=.52,this.fill.color.set(`#9db6c4`);if(!t){let t=At(e.x,e.z,n,1);this.sun.position.y+=t*.2}this.interior&&(this.sun.intensity*=.035,this.hemi.intensity*=.05,this.ambient.intensity*=.08,this.fill.intensity*=.05),this.uniforms.uSunDir.value.copy(t?Nt:St)}},I={spawn:{id:`spawn`,name:`Kelp Bay`,x:0,z:-60,depth:0,radius:260,kind:`surface`,blurb:`Sheltered water. Dawn departure.`},kelp:{id:`kelp`,name:`The Kelp Cathedral`,x:-120,z:90,depth:30,radius:130,kind:`kelp`,blurb:`Sixty-foot stipes, light in shafts.`},reef:{id:`reef`,name:`Coral Terrace`,x:210,z:-160,depth:48,radius:140,kind:`reef`,blurb:`Fossil reef ridges under a strong set.`},wreck:{id:`wreck`,name:`The Verglas`,x:-290,z:330,depth:205,radius:90,kind:`wreck`,blurb:`A 1927 freighter, broken amidships.`},plain:{id:`plain`,name:`Abyssal Plain`,x:40,z:260,depth:320,radius:320,kind:`plain`,blurb:`Flat, cold, tracked by whales.`},whales:{id:`whales`,name:`The Choir`,x:-40,z:480,depth:245,radius:120,kind:`plain`,blurb:`A humpback road along a current-swept ridge.`},vents:{id:`vents`,name:`Erebus Vent Field`,x:420,z:260,depth:420,radius:95,kind:`vent`,blurb:`Fourteen black smokers on the trench shoulder.`},trench:{id:`trench`,name:`Erebus Trench`,x:610,z:520,depth:620,radius:150,kind:`trench`,blurb:`A narrow cut in the shelf, near-black.`},whalefall:{id:`whalefall`,name:`The Fall`,x:-70,z:300,depth:286,radius:35,kind:`plain`,blurb:`A whale carcass and its quiet congregation.`}},Ft={x:0,y:.4,z:-60,heading:24},It=e=>e<0?0:e>1?1:e,Lt=(e,t,n)=>{let r=(n-e)/(t-e);return r<=0?0:r>=1?1:r*r*(3-2*r)},Rt=(e,t,n)=>{let r=(n-e)/(t-e);return r<=0?0:r>=1?1:r*r*r*(r*(r*6-15)+10)},zt=(e,t,n)=>e+(t-e)*n;function L(e,t,n){let r=Math.imul(e|0,374761393)^Math.imul(t|0,668265263)^Math.imul(n|0,0x55fdc781);return r=Math.imul(r^r>>>13,0x4bf19f61),r^=r>>>16,(r>>>0)/4294967296}function R(e,t,n=1337){let r=Math.floor(e),i=Math.floor(t),a=e-r,o=t-i,s=a*a*a*(a*(a*6-15)+10),c=o*o*o*(o*(o*6-15)+10),l=L(r,i,n),u=L(r+1,i,n),d=L(r,i+1,n),f=L(r+1,i+1,n);return zt(zt(l,u,s),zt(d,f,s),c)}var Bt=.8,Vt=.6;function Ht(e,t,n=4,r=17){let i=e,a=t,o=0,s=.5,c=0;for(let e=0;e<n;e++){o+=s*R(i,a,r+e*131),c+=s;let t=(i*Bt-a*Vt)*2.03+13.7,n=(i*Vt+a*Bt)*2.03-7.1;i=t,a=n,s*=.5}return o/c}function Ut(e,t,n=4,r=71){let i=e,a=t,o=0,s=.55,c=0;for(let e=0;e<n;e++){let t=R(i,a,r+e*97),n=1-Math.abs(t*2-1);o+=s*n*n,c+=s;let l=(i*.74-a*.67)*2.11+5.3,u=(i*.67+a*.74)*2.11+11.9;i=l,a=u,s*=.52}return o/c}function z(e,t,n,r,i,a,o=0){let s=e-n,c=t-r,l=s,u=c;if(o!==0){let e=Math.cos(o),t=Math.sin(o);l=s*e-c*t,u=s*t+c*e}let d=l/i,f=u/a;return Math.exp(-(d*d+f*f))}function Wt(e){let t=e>>>0;return()=>(t=Math.imul(t,1664525)+0x3c6ef35f>>>0,t/4294967296)}var Gt=2048,Kt=Gt/2;Gt/512;var qt=[[590,170],[620,350],[620,520],[740,700],[950,900],[1010,1e3]],Jt=100,Yt=32,Xt=(()=>{let e=[{id:`spawn`,x:I.spawn.x,z:I.spawn.z,y:-30,radius:42}];for(let t of Object.values(I)){if(t.kind===`surface`)continue;let n=t.id===`plain`?140:t.id===`whales`?95:t.id===`trench`?55:t.id===`whalefall`?32:60;e.push({id:t.id,x:t.x,z:t.z,y:-t.depth,radius:n})}return e})(),Zt=(e,t)=>150+.12*e;function Qt(e,t){let n=-30,r=Lt(-40,170,t-Zt(e,t));n-=315*r,n+=140*z(e,t,-300,330,115,150),n+=134*z(e,t,-90,490,170,120),n-=200*z(e,t,450,350,260,230),n-=18*z(e,t,210,-160,120,90),n-=65*z(e,t,420,260,120,100);let i=Lt(140,240,t);return n-=65*z(e,t,40,300,280,230)*i,n+=100*z(e,t,-100,290,130,150)*i}var $t=[[-48,-8,17,4.6],[-88,42,21,5.4],[-172,52,26,6.2],[-156,124,20,4.4],[-82,128,16,3.2],[-38,96,12,2.2],[38,-12,19,3.8],[-214,18,25,5.2],[-250,112,30,4.4],[-24,156,14,2.6]];function en(e,t){let n=0;for(let r=0;r<$t.length;r++){let[i,a,o,s]=$t[r],c=(e-i)/o,l=(t-a)/o,u=c*c+l*l;if(u>6)continue;let d=Math.exp(-u*1.9),f=.62+.75*Ut(e*.085+r*11.3,t*.085-r*4.1,2,29+r);n+=s*d*f}return n}function tn(e,t,n){if(n<.01)return 0;let r=0;for(let n=0;n<4;n++){let i=(n-1.5)*31,a=-160+.5*(e-210)+i+15*Math.sin((e-210)*.017+n*1.83)+6*Math.sin((e-210)*.061-n*2.1),o=8.5+3.5*R(n*7.7,e*.022,617),s=3.6+2.4*R(e*.018,n*13.1,313),c=(t-a)/o;c>-4.2&&c<4.2&&(r+=s*Math.exp(-c*c))}return r*n}var nn=[[-82,452,15,55,5.2,.22],[12,496,20,68,6,.16],[-148,512,18,50,4.4,.3],[-34,424,12,34,3,.1]];function rn(e,t){let n=0;for(let r=0;r<nn.length;r++){let[i,a,o,s,c,l]=nn[r],u=z(e,t,i,a,o,s,l);if(u<.001)continue;let d=.8+.35*R(e*.12+r*3.7,t*.03,91+r);n+=c*u*d}return n}function an(e,t,n){let r=z(e,t,-290,330,96,62)*.68;if(r>.002){let i=-205-.14*(t-330)-.05*(e+290);n=zt(n,i,r)}let i=z(e,t,-70,300,44,35)*.55;if(i>.002){let r=-286+.018*(t-300)+.01*(e+70);n=zt(n,r,i)}let a=z(e,t,40,300,260,210)*.96;if(a>.002){let r=-320+.004*(t-300)+.006*(e-40);n=zt(n,r,a)}let o=z(e,t,420,260,118,100)*.78;if(o>.002){let r=-420+.045*(e-420)+.025*(t-260);n=zt(n,r,o)}let s=z(e,t,0,-60,34,28)*.5;return s>.002&&(n=zt(n,-30,s)),n}function on(e,t,n,r){let i=-n,a=z(e,t,210,-160,235,185),o=z(e,t,420,260,150,122),s=z(e,t,-120,62,290,215),c=Lt(230,320,i),l=1-Lt(80,200,i),u=n;u+=(sn(e*.0022,t*.0022,3)-.5)*15,u+=(sn(e*.0058,t*.0058,3,41)-.5)*5.5;let d=.9+2.5*a+4.6*o+1.4*r+.35*c;u+=(Ht(e*.031,t*.031,3,9)-.5)*d,u+=(Ut(e*.062,t*.062,3,23)-.52)*d*.55;let f=.35+.9*s*l+1.2*a+2.1*o;u+=(Ht(e*.13,t*.13,2,51)-.5)*f;let p=Math.sin((e*.86+t*.42)*.053+Ht(e*.004,t*.004,2,77)*7)*.95+Math.sin((e*-.25+t*.94)*.104+Ht(e*.006+3,t*.006,2,87)*5)*.35;return u+=p*c,u+=en(e,t),u+=tn(e,t,a),u+=rn(e,t)}function sn(e,t,n,r=17){let i=R(e*.7+11,t*.7-3,r+7)-.5,a=R(e*.7-5,t*.7+17,r+19)-.5;return Ht(e+i*1.4,t+a*1.4,n,r)}function cn(e,t,n){let r=Lt(770,1015,Math.max(Math.abs(e),Math.abs(t)));if(r<=0)return 0;let i=.4+.9*Ut(e*.0042+3.7,t*.0042-1.1,3,5),a=r*(8+50*Lt(80,300,-n))*i+r*r*8;return Math.min(a,Math.max(0,-6-n))}var ln=0,un=(()=>{let e=[],t=0;for(let e=0;e<qt.length-1;e++){let n=qt[e][0],r=qt[e][1],i=qt[e+1][0],a=qt[e+1][1];t+=Math.hypot(i-n,a-r)}ln=t;let n=0;for(let r=0;r<qt.length-1;r++){let i=qt[r][0],a=qt[r][1],o=qt[r+1][0],s=qt[r+1][1],c=o-i,l=s-a,u=Math.hypot(c,l);e.push({ax:i,az:a,dx:c,dz:l,len:u,len2:u*u,startT:n/t}),n+=u}return e})(),dn={distance:0,t:0};function fn(e,t){let n=1/0,r=0;for(let i=0;i<un.length;i++){let a=un[i],o=((e-a.ax)*a.dx+(t-a.az)*a.dz)/a.len2;o<0?o=0:o>1&&(o=1);let s=a.ax+a.dx*o,c=a.az+a.dz*o,l=(e-s)*(e-s)+(t-c)*(t-c);l<n&&(n=l,r=a.startT+o*a.len/ln)}return dn.distance=Math.sqrt(n),dn.t=r,dn}function pn(e){let t=Lt(.04,.3,e),n=Lt(.24,.62,e);return-420-32*t-198*n}function mn(e,t,n){let r=fn(e,t),i=Jt+16*(R(r.t*13.7,2.3,911)-.5);if(r.distance>i+34)return n;let a=1-Rt(Yt,i,r.distance),o=Lt(0,.085,r.t),s=pn(r.t),c=n-Math.max(0,n-s)*a*o;if(a>.001){let n=Math.sin(Math.PI*It((r.distance-Yt)/(i-Yt))),a=Math.sin((r.distance-Yt)*.17+R(r.t*31,1.7,57)*5)*2.1,s=(Ut(e*.065,t*.065,3,15)-.5)*5.5;c+=n*(a+s)*o}let l=Math.exp(-(((r.distance-i-10)/26)**2))*5.5*o;return c+=l}function hn(e,t,n,r,i){let a=n*.5,o=n/(t-1),s=(r+a)/o,c=(i+a)/o;s<0?s=0:s>t-1.0001&&(s=t-1.0001),c<0?c=0:c>t-1.0001&&(c=t-1.0001);let l=s|0,u=c|0,d=s-l,f=c-u,p=u*t+l,m=p+t,h=e[p],g=e[p+1],_=e[m],v=e[m+1];return zt(zt(h,g,d),zt(_,v,d),f)}function gn(e,t,n,r){let i=n*.5,a=n/(t-1);for(let n=0;n<4;n++)for(let n of r){let r=Math.round((n.x+i)/a),o=Math.round((n.z+i)/a),s=e[o*t+r],c=n.y-s;if(Math.abs(c)<5e-4)continue;let l=n.radius,u=Math.ceil(l*2.4/a);for(let n=Math.max(0,o-u);n<=Math.min(t-1,o+u);n++){let i=(n-o)*a;for(let o=Math.max(0,r-u);o<=Math.min(t-1,r+u);o++){let s=(o-r)*a,u=Math.exp(-(s*s+i*i)/(l*l));u>8e-4&&(e[n*t+o]+=c*u)}}}for(let n of r){let r=(n.x+i)/a,o=(n.z+i)/a,s=Math.floor(r),c=Math.floor(o),l=r-s,u=o-c;if(s<0||c<0||s>=t-1||c>=t-1)continue;let d=c*t+s,f=d+t,p=zt(zt(e[d],e[d+1],l),zt(e[f],e[f+1],l),u),m=n.y-p;if(Math.abs(m)<.002)continue;let h=(1-l)*(1-u),g=l*(1-u),_=(1-l)*u,v=l*u,y=h*h+g*g+_*_+v*v;y<1e-6||(e[d]+=m*h/y,e[d+1]+=m*g/y,e[f]+=m*_/y,e[f+1]+=m*v/y)}}function _n(e={}){let t=Kt,n=new Float32Array(263169),r=e.seed??20261212,i=Wt(r),a=(i()-.5)*.37,o=(i()-.5)*.37;for(let e=0;e<513;e++){let t=-1024+e*4;for(let i=0;i<513;i++){let s=-1024+i*4,c=an(s+a,t+o,Qt(s+a,t+o)),l=on(s+a,t+o,c,.5+.5*L(i,e,r));l+=cn(s,t,l),l=mn(s,t,l),n[e*513+i]=l}}return gn(n,513,Gt,Xt),{data:n,res:513,size:Gt,half:t,cell:4,anchors:[...Xt]}}function vn(e,t,n,r,i){let a=Ht(e*.031,t*.031,3,404),o=Ht(e*.115,t*.115,2,505),s=z(e,t,210,-160,260,205),c=z(e,t,-120,60,300,235),l=z(e,t,420,260,155,130),u=z(e,t,-290,330,130,88),d=Lt(220,315,r),f=Lt(360,560,r),p=Lt(.16,.45,n+(a-.5)*.13);p=Math.max(p,c*Lt(.055,.22,n)*Lt(.42,.78,a)),p=Math.max(p,f*Lt(.1,.3,n)),p=Math.min(1,p);let m=s*(.28+.72*o)*(1-p*.85)*(1-Lt(.32,.58,n));m+=u*.22*o*(1-p),m=Math.min(1,m);let h=d*(1-p)*(.62+.38*o);h=Math.min(1,h);let g=1-p-m-h;if(g<.02){let e=g-.02,t=p+m+h;if(t>1e-4){let n=1+e/t;p*=n,m*=n,h*=n}g=.02}i.sand=g,i.silt=h,i.rock=p,i.rubble=m,i.mat=(1-p*.5)*l*Lt(.22,.7,o),i.depth=r,i.slope=n}function yn(e,t,n,r){let i=Ht(e*.0082,t*.0082,3,909),a=Ht(e*.052,t*.052,2,313),o=z(e,t,420,260,155,130),s=z(e,t,-120,60,300,235),c=z(e,t,210,-160,260,205),l=.78+.38*i+.08*a;l*=1-o*.14,l*=1-Lt(480,620,n)*.12,r.r=l*(1+.045*(a-.5)+c*.035),r.g=l*(1+.03*(1-i)+s*.025),r.b=l*(.94+.09*(1-i)-c*.03)}var bn=()=>({sand:0,silt:0,rock:0,rubble:0,mat:0,depth:0,slope:0});function xn(e,t={}){let n=Math.max(320,Math.min(360,Math.round(t.segments??352))),r=t.skirtDepth??170,i=n+1,a=i*i,o=a+4*i,s=n*n*2+4*n*2,c=new Float32Array(o*3),l=new Float32Array(o*3),u=new Float32Array(o*3),d=new Float32Array(o*4),f=new Float32Array(o),p=new Uint32Array(s*3),m=e.half,h=e.size/n,g=Math.max(e.cell,h*.65),_=bn(),v={r:1,g:1,b:1},y=0;for(let t=0;t<i;t++){let n=-m+t*h;for(let t=0;t<i;t++){let r=-m+t*h,i=hn(e.data,e.res,e.size,r,n),a=hn(e.data,e.res,e.size,r-g,n),o=hn(e.data,e.res,e.size,r+g,n),s=hn(e.data,e.res,e.size,r,n-g),p=hn(e.data,e.res,e.size,r,n+g),b=a-o,x=2*g,ee=s-p,S=1/Math.hypot(b,x,ee);b*=S,x*=S,ee*=S;let C=Math.max(0,-i);vn(r,n,1-x,C,_),yn(r,n,C,v),c[y*3]=r,c[y*3+1]=i,c[y*3+2]=n,l[y*3]=b,l[y*3+1]=x,l[y*3+2]=ee,u[y*3]=v.r,u[y*3+1]=v.g,u[y*3+2]=v.b,d[y*4]=_.sand,d[y*4+1]=_.silt,d[y*4+2]=_.rock,d[y*4+3]=_.rubble,f[y]=_.mat,y++}}let b=0;for(let e=0;e<n;e++){let t=e*i,r=t+i;for(let e=0;e<n;e++){let n=t+e,i=n+1,a=r+e,o=a+1;p[b++]=n,p[b++]=a,p[b++]=i,p[b++]=i,p[b++]=a,p[b++]=o}}let x=a,ee=.62,S=(e,t,n,i,a)=>{let o=x;for(let a=0;a<=t;a++){let t=e(a),o=c[t*3],s=c[t*3+1],p=c[t*3+2];c[x*3]=o,c[x*3+1]=s-r,c[x*3+2]=p,l[x*3]=n,l[x*3+1]=0,l[x*3+2]=i,u[x*3]=ee,u[x*3+1]=ee,u[x*3+2]=ee,d[x*4]=.05,d[x*4+1]=.25,d[x*4+2]=.7,d[x*4+3]=0,f[x]=0,x++}for(let n=0;n<t;n++){let t=e(n),r=e(n+1),i=o+n,s=o+n+1;p[b++]=t,p[b++]=a?r:i,p[b++]=a?i:r,p[b++]=r,p[b++]=a?s:i,p[b++]=a?i:s}};S(e=>e*i,n,1,0,!0),S(e=>e*i+n,n,-1,0,!1),S(e=>e,n,0,1,!1),S(e=>n*i+e,n,0,-1,!0);let C=new D;return C.setAttribute(`position`,new M(c,3)),C.setAttribute(`normal`,new M(l,3)),C.setAttribute(`aColor`,new M(u,3)),C.setAttribute(`aSplat`,new M(d,4)),C.setAttribute(`aVent`,new M(f,1)),C.setIndex(new M(p,1)),C.computeBoundingSphere(),C.computeBoundingBox(),{geometry:C,triangles:s,vertices:o}}function Sn(e){let t={uFlood:{value:0},uFloodColor:{value:new N(1,.84,.62)},uDetail:{value:1},uCausticScale:{value:1}},n=new Xe({uniforms:{...t,uTime:e.uTime,uSunDir:e.uSunDir,uSunColor:e.uSunColor,uWaterDeep:e.uWaterDeep,uWaterShallow:e.uWaterShallow,uWaterAbsorb:e.uWaterAbsorb,uScatter:e.uScatter,uFogDensity:e.uFogDensity,uCaustic:e.uCaustic,uUnderwater:e.uUnderwater,uCameraDepth:e.uCameraDepth,uSeaState:e.uSeaState,uSubPos:e.uSubPos,uSubForward:e.uSubForward},vertexShader:`
      precision highp float;
      attribute vec3 aColor;
      attribute vec4 aSplat;
      attribute float aVent;

      varying vec3 vWorld;
      varying vec3 vNormalW;
      varying vec3 vColor;
      varying vec4 vSplat;
      varying float vVent;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vColor = aColor;
        vSplat = aSplat;
        vVent = aVent;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,fragmentShader:`
      precision highp float;
      ${Tt}

      uniform vec3 uSubPos;
      uniform vec3 uSubForward;
      uniform float uFlood;
      uniform vec3 uFloodColor;
      uniform float uDetail;
      uniform float uCausticScale;

      varying vec3 vWorld;
      varying vec3 vNormalW;
      varying vec3 vColor;
      varying vec4 vSplat;
      varying float vVent;

      // cheap 3-octave variants keep the seabed affordable at 60 FPS
      float fbm3(vec2 p) {
        float v = 0.0;
        v += 0.55 * vnoise(p);
        p = vec2(p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8) * 2.03 + 13.1;
        v += 0.28 * vnoise(p);
        p = vec2(p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8) * 2.03 + 7.3;
        v += 0.14 * vnoise(p);
        return v / 0.97;
      }

      float ridgeN(vec2 p) {
        return 1.0 - abs(vnoise(p) * 2.0 - 1.0);
      }

      void main() {
        vec2 p = vWorld.xz;
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vWorld);
        float dist = length(cameraPosition - vWorld);
        float depth = max(-vWorld.y, 0.0);

        float macro = fbm3(p * 0.0125 + vec2(3.1, 7.7));
        float mid = fbm3(p * 0.082 + vec2(macro * 3.4, -macro * 2.2) + 11.0);
        float fine = vnoise(p * 0.72 + macro * 9.0);
        float micro = vnoise(p * 2.9 + mid * 3.0);
        float crack = pow(1.0 - abs(fbm3(p * 0.27 + vec2(5.3, -2.1)) * 2.0 - 1.0), 5.0);

        // weights are baked per vertex, then broken up at higher frequency
        float sandW = vSplat.x;
        float siltW = vSplat.y;
        float rockW = vSplat.z;
        float rubbleW = vSplat.w;
        sandW *= 0.82 + 0.26 * mid;
        siltW *= 0.84 + 0.22 * fine;
        rockW *= 0.72 + 0.44 * ridgeN(p * 0.19);
        rubbleW *= 0.78 + 0.32 * fine;
        float wsum = max(sandW + siltW + rockW + rubbleW, 0.0001);
        sandW /= wsum; siltW /= wsum; rockW /= wsum; rubbleW /= wsum;

        // --- sediment / rock / rubble palette (linear working space)
        vec3 sandA = vec3(0.36, 0.325, 0.255);
        vec3 sandB = vec3(0.235, 0.22, 0.18);
        vec3 sandCol = mix(sandB, sandA, smoothstep(0.28, 0.72, macro * 0.72 + mid * 0.4));

        vec3 siltA = vec3(0.19, 0.185, 0.16);
        vec3 siltB = vec3(0.125, 0.128, 0.115);
        vec3 siltCol = mix(siltB, siltA, smoothstep(0.25, 0.78, mid * 0.8 + fine * 0.3));

        vec3 rockA = vec3(0.175, 0.178, 0.168);
        vec3 rockB = vec3(0.075, 0.082, 0.08);
        vec3 rockCol = mix(rockB, rockA, smoothstep(0.18, 0.82, ridgeN(p * 0.42 + vec2(1.7, 8.3))));
        rockCol = mix(rockCol, vec3(0.045, 0.05, 0.048), crack * 0.55);
        // manganese / lichen-like speckle
        rockCol += vec3(0.05, 0.052, 0.035) * smoothstep(0.72, 0.95, ridgeN(p * 1.7));

        vec3 rubbleA = vec3(0.28, 0.22, 0.16);
        vec3 rubbleB = vec3(0.15, 0.155, 0.12);
        vec3 rubbleCol = mix(rubbleB, rubbleA, smoothstep(0.2, 0.8, fine));
        rubbleCol = mix(rubbleCol, vec3(0.32, 0.245, 0.22), smoothstep(0.78, 0.96, fine) * 0.5);
        rubbleCol *= 0.82 + 0.3 * smoothstep(0.2, 0.8, mid);

        vec3 albedo = sandCol * sandW + siltCol * siltW + rockCol * rockW + rubbleCol * rubbleW;
        albedo *= vColor;

        // Drift lines of dark organic detritus break up the sediment flats.
        float drift = smoothstep(0.58, 0.86, fbm3(p * 0.16 + vec2(-4.0, 2.0)));
        albedo = mix(albedo, vec3(0.075, 0.072, 0.052), drift * 0.38);
        // Gravel speckle near the camera.
        float pebble = smoothstep(0.80, 0.96, vnoise(p * 6.5 + fine * 2.0));
        albedo = mix(albedo, vec3(0.07, 0.068, 0.055), pebble * 0.45 * rubbleW * exp(-dist / 40.0));

        // Near-field grain and shell hash: without it the sediment is a flat
        // mint sheet under the caustics.
        float grainFade = exp(-dist / 55.0);
        float grain = vnoise(p * 3.7 + mid * 3.0);
        albedo *= 1.0 - (0.20 * grain + 0.10 * vnoise(p * 11.0 + 7.0)) * grainFade;
        float shells = smoothstep(0.86, 0.97, vnoise(p * 9.0 + 31.0)) * smoothstep(0.3, 0.9, sandW) * grainFade;
        albedo = mix(albedo, vec3(0.48, 0.46, 0.40), shells * 0.55);

        // --- bacterial mats and mineral crusts around the vent field
        float vent = smoothstep(0.08, 0.8, vVent);
        float matPatch = vent * smoothstep(0.32, 0.68, mid + 0.18);
        vec3 matCol = mix(vec3(0.055, 0.068, 0.035), vec3(0.27, 0.28, 0.22), smoothstep(0.55, 0.9, fine));
        albedo = mix(albedo, matCol, matPatch * 0.88);
        float crust = vent * smoothstep(0.66, 0.94, ridgeN(p * 0.9 + 4.0));
        albedo = mix(albedo, vec3(0.34, 0.33, 0.29), crust * 0.55);
        // pale mat veils
        albedo = mix(albedo, vec3(0.38, 0.375, 0.33), vent * smoothstep(0.82, 0.98, fine) * 0.35);

        // --- detail height & normals
        float sedW = clamp(sandW + siltW * 0.85 + rubbleW * 0.25, 0.0, 1.0);
        float ripAngle = 0.55 + (macro - 0.5) * 1.4;
        vec2 ripDir = vec2(cos(ripAngle), sin(ripAngle));
        float ripPhase = dot(p, ripDir) * 3.1 + fbm3(p * 0.055 + macro * 3.0) * 6.5;
        float rip = sin(ripPhase);
        float ripCos = cos(ripPhase);
        // A second, longer dune train gives the bottom readable relief at
        // 20-50 m instead of a flat green sheet.
        float dunePhase = dot(p, vec2(0.86, 0.51)) * 0.62 + fbm3(p * 0.022) * 4.2;
        float dune = sin(dunePhase);

        float detailH = rip * 0.075 * sedW;
        detailH += dune * 0.16 * sedW;
        detailH += (micro - 0.5) * 0.024 * sedW;
        detailH += (ridgeN(p * 0.85 + fine * 2.0) - 0.5) * 0.085 * rubbleW;
        detailH += (ridgeN(p * 0.42 + 3.7) - 0.5) * 0.12 * rockW;

        float detailFade = exp(-dist / 70.0);
        float amp = (0.9 + 0.55 * rockW) * detailFade * uDetail;

        vec3 dpx = dFdx(vWorld);
        vec3 dpy = dFdy(vWorld);
        float dhx = dFdx(detailH);
        float dhy = dFdy(detailH);
        float det = dpx.x * dpy.z - dpx.z * dpy.x;
        float gx = 0.0;
        float gz = 0.0;
        if (abs(det) > 1e-7) {
          gx = (dhx * dpy.z - dpx.z * dhy) / det;
          gz = (dpx.x * dhy - dhy * 0.0 - dhy * 0.0 - dhx * dpy.x) / det;
        }
        N = normalize(vec3(N.x - gx * amp, N.y, N.z - gz * amp));

        // a touch of ripple shading even where derivatives are unstable
        N.xz -= ripDir * ripCos * 0.075 * sedW * detailFade * uDetail;
        N.xz -= vec2(0.86, 0.51) * cos(dunePhase) * 0.07 * sedW * detailFade * uDetail;

        // --- lighting (matches the underwater light rig closely enough)
        float ndl = max(dot(N, uSunDir), 0.0);
        float sunDepth = exp(-depth / 48.0);
        vec3 sun = uSunColor * ndl * sunDepth * 0.46;
        vec3 ambient = mix(uScatter * 0.58, uWaterDeep * 1.9, clamp(depth / 330.0, 0.0, 1.0));
        ambient *= 0.58 + 0.42 * max(N.y, 0.0);
        ambient += uWaterShallow * 0.035 * exp(-depth / 55.0);

        // broad sediment albedo lift where the bottom faces the surface
        albedo *= 0.88 + 0.14 * N.y;
        vec3 col = albedo * (ambient + sun);
        // Fake the self-shadowing of the ripple train: an up-facing trough
        // under an overhead sun would otherwise read completely flat.
        float relief = clamp(0.5 + detailH * 2.4, 0.0, 1.0);
        col *= 0.55 + 0.75 * relief;
        // Steep faces fall away into the water column.
        col *= 0.62 + 0.52 * clamp(N.y, 0.0, 1.0);

        // --- caustics: only upward faces, only where sun reaches
        vec3 caus = caustic(p * 2.5 + macro * 0.6, uTime);
        float ci = causticIntensity(depth) * uCausticScale * smoothstep(0.12, 0.72, N.y);
        vec3 causTint = uSunColor * vec3(0.62, 0.88, 1.0);
        col += albedo * caus.x * causTint * ci * 0.45;

        // wet specular sheen on silt and polished rock
        vec3 H = normalize(V + uSunDir);
        float spec = pow(max(dot(N, H), 0.0), 46.0);
        col += uSunColor * spec * (0.035 + 0.05 * siltW) * sunDepth;

        // --- vessel floodlights (two virtual lamps on the bow)
        if (uFlood > 0.001) {
          vec3 fwd = normalize(uSubForward);
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
          vec3 lampDir = normalize(fwd - vec3(0.0, 0.52, 0.0));
          vec3 lampBase = uSubPos + fwd * 24.5;
          vec3 lp0 = lampBase + right * 2.3;
          vec3 lp1 = lampBase - right * 2.3;
          vec3 L0 = lp0 - vWorld;
          vec3 L1 = lp1 - vWorld;
          float d0 = dot(L0, L0);
          float d1 = dot(L1, L1);
          float c0 = smoothstep(0.78, 0.95, dot(normalize(-L0), lampDir));
          float c1 = smoothstep(0.78, 0.95, dot(normalize(-L1), lampDir));
          float a0 = uFlood * 120.0 / (1.0 + d0 * 0.36);
          float a1 = uFlood * 120.0 / (1.0 + d1 * 0.36);
          col += albedo * uFloodColor * (c0 * a0 + c1 * a1);
        }

        // --- shared water fog, identical to ocean and life
        col = waterFog(col, dist, vWorld);

        // tiny dither against banding in the deep
        col += (hash12(gl_FragCoord.xy) - 0.5) * (1.0 / 255.0);
        gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
      }
    `});return n.toneMapped=!0,{material:n,own:t}}var Cn=class{group=new k;mesh;material;field;anchors=[];triangles;vertices;own;floodTarget=0;floodLevel=0;qualityTier=`high`;constructor(e,t={}){this.field=_n({seed:t.seed});let n=xn(this.field,{segments:t.segments}),{material:r,own:i}=Sn(e);this.material=r,this.own=i,this.triangles=n.triangles,this.vertices=n.vertices,this.mesh=new O(n.geometry,r),this.mesh.name=`Seabed`,this.mesh.receiveShadow=!0,this.mesh.castShadow=!1,this.mesh.frustumCulled=!0,this.group.name=`Terrain`,this.group.add(this.mesh);for(let e of Object.values(I))this.anchors.push({id:e.id,name:e.name,x:e.x,z:e.z,groundY:this.getHeight(e.x,e.z),radius:e.radius})}init(e){return Promise.resolve()}update(e){let t=e&&typeof e.dt==`number`?Math.min(Math.max(e.dt,0),.1):0;if(t<=0)return;if(Math.abs(this.floodTarget-this.floodLevel)<.0015){this.floodLevel=this.floodTarget,this.own.uFlood.value=this.floodLevel;return}let n=1-Math.exp(-9*t);this.floodLevel+=(this.floodTarget-this.floodLevel)*n,this.own.uFlood.value=this.floodLevel}getHeight(e,t){return hn(this.field.data,this.field.res,this.field.size,e,t)}heightAt(e,t){return this.getHeight(e,t)}getCollisionHeight(e,t,n=.35){return this.getHeight(e,t)+n}getNormal(e,t,n=new E){let r=this.field.cell,i=this.getHeight(e-r,t),a=this.getHeight(e+r,t),o=this.getHeight(e,t-r),s=this.getHeight(e,t+r);return n.set(i-a,2*r,o-s),n.normalize()}getSlope(e,t){let n=this.field.cell,r=(this.getHeight(e+n,t)-this.getHeight(e-n,t))/(2*n),i=(this.getHeight(e,t+n)-this.getHeight(e,t-n))/(2*n);return Math.hypot(r,i)}getSplat(e,t,n=bn()){return vn(e,t,1-this.getNormal(e,t).y,Math.max(0,-this.getHeight(e,t)),n),n}setQuality(e){let t=typeof e==`string`?e:e.tier;this.qualityTier=t,t===`cinematic`||t===`high`?(this.own.uDetail.value=1,this.own.uCausticScale.value=1):t===`balanced`?(this.own.uDetail.value=.65,this.own.uCausticScale.value=.65):(this.own.uDetail.value=.28,this.own.uCausticScale.value=0)}get tier(){return this.qualityTier}setFloodlights(e){this.floodTarget=e===!0?1:e===!1?0:Math.max(0,Math.min(1,e))}dispose(){this.mesh.geometry.dispose(),this.material.dispose(),this.group.clear()}};function wn(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new D;c.morphTargetsRelative=s;let l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0,p=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let t in d.morphAttributes){if(!i.has(t))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;if(d.morphAttributes[t].length!==e[0].morphAttributes[t].length)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have the same number of morph targets for the "`+t+`" morph attribute.`),null;o[t]===void 0&&(o[t]=[]),o[t].push(d.morphAttributes[t]),p++}if(p!==i.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of morph attributes.`),null;if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=Tn(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t!==0){c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=Tn(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}}return c}function Tn(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;if(i===-1&&(i=s.gpuType),i!==s.gpuType)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new M(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}function En(e,t){if(t===0)return console.warn(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles.`),e;if(t===2||t===1){let n=e.getIndex();if(n===null){let t=[],r=e.getAttribute(`position`);if(r!==void 0){for(let e=0;e<r.count;e++)t.push(e);e.setIndex(t),n=e.getIndex()}else return console.error(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible.`),e}let r=n.count-2,i=[];if(t===2)for(let e=1;e<=r;e++)i.push(n.getX(0)),i.push(n.getX(e)),i.push(n.getX(e+1));else for(let e=0;e<r;e++)e%2==0?(i.push(n.getX(e)),i.push(n.getX(e+1)),i.push(n.getX(e+2))):(i.push(n.getX(e+2)),i.push(n.getX(e+1)),i.push(n.getX(e)));return i.length/3!==r&&console.error(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.`),e.setIndex(i),e.clearGroups(),e}return console.error(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:`,t),e}function Dn(e){let t=e;return t.index&&(t=t.toNonIndexed()),t.deleteAttribute(`uv`),t.deleteAttribute(`uv1`),t.deleteAttribute(`tangent`),t.attributes.normal||t.computeVertexNormals(),t}var On=new N;function B(e,t,n=.08,r=0,i=1){let a=Dn(e),o=a.attributes.position,s=o.count,c=new Float32Array(s*3);On.set(t);let l=On.r,u=On.g,d=On.b;for(let e=0;e<s;e++){let t=o.getX(e),a=o.getY(e),s=o.getZ(e),f=R(t*.33+i*7.1,a*.61+s*.27,i+3),p=R(t*.12+s*.09,a*1.6,i+9),m=1+(f-.5)*n,h=l*m*(1+p*r*.9+r*.16),g=u*m*(1+p*r*.3),_=d*m*(1-p*r*.18);c[e*3]=Math.max(0,h),c[e*3+1]=Math.max(0,g),c[e*3+2]=Math.max(0,_)}return a.setAttribute(`color`,new M(c,3)),a}function kn(e){if(e.length===0)throw Error(`mergeParts: no parts`);let t=wn(e,!1);if(!t)throw Error(`mergeParts: incompatible attributes`);return t.computeBoundingSphere(),t.computeBoundingBox(),t}function V(e,t,n,r,i=0,a=0,o=0,s=1,c=s,l=s){return(s!==1||c!==1||l!==1)&&e.scale(s,c,l),i!==0&&e.rotateX(i),a!==0&&e.rotateY(a),o!==0&&e.rotateZ(o),e.translate(t,n,r),e}function An(){return new j({color:0xffffff,vertexColors:!0,roughness:.82,metalness:.42,side:2,envMapIntensity:.55})}function jn(){return new j({color:0xc9a35b,vertexColors:!0,roughness:.33,metalness:.92,envMapIntensity:.9})}function Mn(){return new j({color:659988,vertexColors:!0,roughness:.12,metalness:.55,envMapIntensity:1})}function Nn(){return new j({color:0xffffff,vertexColors:!0,roughness:.94,metalness:.04,envMapIntensity:.35})}function Pn(){return new j({color:0xffffff,vertexColors:!0,roughness:.88,metalness:0,envMapIntensity:.4})}function Fn(){return new j({color:0xffffff,vertexColors:!0,roughness:1,metalness:0,envMapIntensity:.3})}var In=4,Ln=-58,Rn=[[-1,1],[-1,.92],[-1,.82],[-.995,.68],[-.985,.52],[-.965,.37],[-.93,.24],[-.87,.13],[-.77,.055],[-.62,.015],[-.42,0],[0,0],[.42,0],[.62,.015],[.77,.055],[.87,.13],[.93,.24],[.965,.37],[.985,.52],[.995,.68],[1,.82],[1,.92],[1,1]],zn=new Ie(Rn.map(([e,t])=>new E(e,t,0)),!1,`centripetal`).getSpacedPoints(56).map(e=>[e.x,Math.max(0,Math.min(1,e.y))]),Bn=zn.length,Vn=[3,6,9,16,19,21].map(e=>{let[t,n]=Rn[e],r=0,i=1/0;for(let e=0;e<Bn;e++){let a=zn[e][0]-t,o=zn[e][1]-n,s=a*a+o*o;s<i&&(i=s,r=e)}return r});function Hn(e,t){if(e){let e=Math.max(0,Math.min(1,(t-.5)/.5))**1.25;return{z:In+54*t,beam:8.15*(1-.955*e),deck:9.05+1.15*Un((t-.55)/.45),keel:.15+1.55*Un((t-.42)/.58)**1.7,breakJag:0}}let n=Math.max(0,Math.min(1,(t-.6)/.4))**1.25;return{z:-4-(Math.abs(Ln)-In)*t,beam:8.15*(1-.8*n),deck:9-.95*Un((t-.35)/.65),keel:.15+1.5*Un((t-.45)/.55)**1.6,breakJag:0}}function Un(e){let t=e<0?0:e>1?1:e;return t*t*(3-2*t)}function Wn(e,t,n){let[r,i]=zn[t],a=r*e.beam,o=e.keel+i*(e.deck-e.keel),s=e.z;return e.breakJag>0&&(s+=(L(t,n,17)-.5)*e.breakJag),new E(a,o,s)}function Gn(e,t,r){let i=[];for(let e=0;e<=112;e++){let n=Hn(t,e/112);e===0&&(n.breakJag=3),i.push(n)}let a=i.map(e=>zn.map((t,n)=>Wn(e,n,r))),o=[],s=[];for(let e=0;e<a.length;e++)for(let t=0;t<Bn;t++){let n=a[e][t];o.push(n.x,n.y,n.z)}let c=Bn;for(let e=0;e<a.length-1;e++)for(let t=0;t<c-1;t++){let n=e*c+t,r=n+1,i=(e+1)*c+t,a=i+1;s.push(n,i,r,r,i,a)}let u=new D;u.setAttribute(`position`,new l(o,3)),u.setIndex(s),u.computeVertexNormals(),e.push(B(u,`#5b584f`,.2,.85,r*3+1));let d=[],f=[];for(let e=0;e<a.length;e++){let t=i[e];for(let n=0;n<=14;n++){let i=n/14*2-1,a=i*t.beam*.995,o=.32*(1-i*i),s=t.z;e===0&&(s+=(L(n,r,29)-.5)*2.8),d.push(a,t.deck+o,s)}}for(let e=0;e<a.length-1;e++)for(let t=0;t<14;t++){let n=e*15+t,r=n+1,i=(e+1)*15+t,a=i+1;f.push(n,i,r,r,i,a)}let p=new D;p.setAttribute(`position`,new l(d,3)),p.setIndex(f),p.computeVertexNormals(),e.push(B(p,`#67655b`,.22,.7,r*3+2));let m=t=>{let n=[],i=[];for(let e=0;e<a.length;e++){let r=a[e][t],i=a[e][Math.max(0,t-1)],o=a[e][Math.min(t+1,Bn-1)],s=o.x-i.x,c=o.y-i.y,l=Math.hypot(s,c)||1,u=c/l,d=-s/l,f=.045,p=.055;n.push(r.x+u*f-s/l*p,r.y+d*f-c/l*p,r.z,r.x+u*f+s/l*p,r.y+d*f+c/l*p,r.z)}for(let e=0;e<a.length-1;e++){let t=e*2;i.push(t,t+2,t+1,t+1,t+2,t+3)}let o=new D;o.setAttribute(`position`,new l(n,3)),o.setIndex(i),o.computeVertexNormals(),e.push(B(o,`#3b3027`,.18,.9,r+40+t))};for(let e of Vn)m(e);for(let t=8;t<a.length-6;t+=9){let n=[],i=[];for(let e=0;e<Bn;e++){let r=a[t][e];n.push(r.x*1.006,r.y+.015,r.z),n.push(r.x*1.006,r.y+.015,r.z+.12)}for(let e=0;e<Bn-1;e++){let t=e*2;i.push(t,t+1,t+2,t+2,t+1,t+3)}let o=new D;o.setAttribute(`position`,new l(n,3)),o.setIndex(i),o.computeVertexNormals(),e.push(B(o,`#3f3429`,.16,.9,r+80+t))}let h=a[0];for(let n=0;n<h.length-1;n++){if(L(n,r,41)<.62)continue;let i=h[n],a=h[n+1],o=.5+L(n,r,43)*1.5,s=.2+L(n,r,47)*.9,c=new E(i.x,i.y,i.z+(t?s:-s)),u=new E(a.x,a.y,a.z+(t?o:-o)),d=new D;d.setAttribute(`position`,new l([i.x,i.y,i.z,a.x,a.y,a.z,c.x,c.y,c.z,u.x,u.y,u.z],3)),d.setIndex([0,1,2,1,3,2]),d.computeVertexNormals(),e.push(B(d,`#6b3f2b`,.22,1.2,r+120+n))}for(let t of[-1,1]){let n=[],a=[];for(let e=0;e<i.length;e++){let a=i[e],o=t*a.beam*.998,s=a.z;e===0&&(s+=(L(t+2,r,59)-.5)*2.4),n.push(o,a.deck,s,o,a.deck+(e<i.length-2?.82:.36),s),e>0&&L(e,r+t*13,61)>.83&&(n[n.length-2]=a.deck+.2)}for(let e=0;e<i.length-1;e++){let t=e*2;a.push(t,t+2,t+1,t+1,t+2,t+3)}let o=new D;o.setAttribute(`position`,new l(n,3)),o.setIndex(a),o.computeVertexNormals(),e.push(B(o,`#5f5a4f`,.18,.8,r+160+t))}let g=new n(1,5,3),_=(t,n,i,a,o)=>{let s=g.clone();s.scale(a,a,a),s.translate(t,n,i),e.push(B(s,o,.16,1.1,r+Math.round(i*7+t*13)))},v=(e,t)=>{let n=a[e][t],r=a[e][Math.max(0,t-1)],i=a[e][Math.min(Bn-1,t+1)],o=i.x-r.x,s=i.y-r.y,c=Math.hypot(o,s)||1,l=s/c,u=-o/c;_(n.x+l*.075,n.y+u*.075,n.z,.062,`#443528`)};for(let e of Vn)for(let t=2;t<a.length-1;t+=4)v(t,e);for(let e=10;e<a.length-8;e+=20)for(let t=1;t<Bn-1;t++)v(e,t);for(let t=0;t<5;t++){let n=1+t*4,o=i[n],s=[];for(let e=2;e<Bn-2;e+=2){let t=a[n][e];s.push(new E(t.x*.9,t.y+(t.y<o.keel+.4?.3:0),t.z))}let c=new Ie(s,!1,`centripetal`),l=new x(c,48,.16,4,!1);e.push(B(l,`#392d21`,.2,1.1,r+200+t));let u=V(new A(o.beam*1.82,.28,.3),0,o.deck-.45,o.z);e.push(B(u,`#33281e`,.18,1,r+210+t));for(let n of[-1,1]){let i=V(new A(.22,1.15,.26),n*(o.beam*.88),o.deck-1.05,o.z);e.push(B(i,`#2f251b`,.18,1,r+215+t))}}return{stations:i,ringCount:112,rings:a}}function Kn(e,t,r,i){let a=V(new A(10.4,5.2,11.5,1,1,1),0,11.95,13);e.push(B(a,`#726b5b`,.2,.75,901));let o=V(new A(11.4,.35,12.5),0,14.6,13);e.push(B(o,`#5a4b3b`,.14,.8,902));let s=V(new A(11.6,2.8,9.6),0,10.65,10.8);e.push(B(s,`#6b6455`,.2,.8,903));for(let t of[-1,1]){let n=V(new A(5.2,.28,4.2),t*7.4,13.899999999999999,16.4);e.push(B(n,`#665f51`,.16,.7,904+t));let r=V(new A(.18,2.2,3.2),t*8.4,12.45,16.2);e.push(B(r,`#4d463b`,.18,.8,905+t))}for(let t=0;t<5;t++){let n=-3.9+t*1.95,i=V(new A(1.55,1.1,.08),n,12.55,18.78);r.push(B(i,`#0b1416`,.08,.1,910+t));let a=V(new A(1.75,1.3,.12),n,12.55,18.72);e.push(B(a,`#3b332a`,.1,.9,920+t))}for(let e of[-1,1])for(let t=0;t<3;t++){let n=V(new A(.08,.9,1.35),e*5.22,12.6,10.2+t*2.1);r.push(B(n,`#0a1214`,.06,.1,930+t))}for(let t of[-1,1]){for(let n=0;n<6;n++){let r=t*(5.7+n*.6),i=V(new F(.035,.035,1.05,5),r,14.85,18.4);e.push(B(i,`#4c3b2b`,.12,1,940+n))}let n=V(new F(.03,.03,3.1,5),t*7.2,15.35,18.4,0,0,Math.PI/2);e.push(B(n,`#4a3827`,.1,1,960+t))}for(let t of[-.55,.55]){let n=V(new F(.035,.035,5.4,5),t,11.75,19.2,.12,0,0);e.push(B(n,`#6a5334`,.12,1,980))}for(let t=0;t<8;t++){let n=V(new F(.025,.025,1.15,4),0,9.85+t*.62,19.2,0,0,Math.PI/2);e.push(B(n,`#5f4a31`,.14,1,990+t))}t.push(B(V(new F(.34,.42,.16,14),1,14.88,17),`#8b6b38`,.1,.2,1e3)),t.push(B(V(new F(.1,.14,.82,10),1,15.370000000000001,17),`#a07a40`,.08,.15,1001)),t.push(B(V(new A(.52,.34,.18),1,15.83,17),`#b48a45`,.08,.1,1002));let c=V(new Oe(.17,16),1,15.83,17.095);t.push(B(c,`#c8b070`,.05,.1,1003));let l=V(new A(.055,.06,.62),1,15.83,17.24,-.5,0,0);t.push(B(l,`#c9a35b`,.06,.1,1004)),t.push(B(V(new n(.075,8,6),1,15.96,17.48),`#e0c58a`,.04,0,1005));for(let e of[-1,1])t.push(B(V(new F(.11,.12,.06,12),1+e*.65,15.15,16.9),`#9b7a43`,.06,.1,1006+e));t.push(B(V(new F(.3,.42,.9,12),-1.7,15.25,17),`#7d6136`,.1,.2,1010)),t.push(B(V(new n(.34,12,8),-1.7,15.8,17),`#8c6c3c`,.06,.1,1011));let u=V(new _(.52,.055,5,14),-1.7,16.150000000000002,17,0,0,0);t.push(B(u,`#a27c42`,.07,.1,1012));for(let e=0;e<8;e++){let n=e/8*Math.PI*2,r=V(new F(.025,.025,.95,4),-1.7+Math.cos(n)*.47,16.150000000000002+Math.sin(n)*.47,17,0,0,n);t.push(B(r,`#96713b`,.08,.15,1013+e))}t.push(B(V(new F(.12,.16,1.3,8),-1.7,15.450000000000001,17),`#6f5732`,.1,.2,1022)),e.push(B(V(new F(.38,.44,.55,12),-3.2,15.149999999999999,15,Math.PI/2,0,0),`#4d4b44`,.1,.7,1030));let d=V(new Oe(.33,14),-3.2,15.149999999999999,15.3);r.push(B(d,`#182a2c`,.05,.05,1031));let f=V(new F(.16,.26,9.5,8),.6,17.95,13.5,.1,0,.06);e.push(B(f,`#5a4e3c`,.15,.9,1040));let p=V(new F(.1,.12,5.8,6),.6,20.35,13.5,0,0,Math.PI/2);e.push(B(p,`#4f4435`,.12,.9,1041));let m=V(new F(.07,.1,2.8,6),.6,21.45,13.8,.5,0,0);e.push(B(m,`#4b4032`,.14,.9,1042))}function qn(e,t,r){let i=9.25,a=(t,n,i)=>{for(let r of[-1,1]){let a=V(new A(.28,.75,i),r*n*.5,9.6,t);e.push(B(a,`#51483a`,.14,.9,1301+r));let o=V(new A(n,.75,.28),0,9.6,t+r*i*.5);e.push(B(o,`#51483a`,.14,.9,1303+r))}let a=V(new A(n-.45,.16,i-.45),0,9.19,t);r.push(B(a,`#080c0c`,.05,.05,1305));for(let r=0;r<3;r++){let a=V(new A(.22,.2,i*.7),-n*.28+r*n*.22,9.4+r*.06,t+.6,.1+r*.08,.2,0);e.push(B(a,`#3e3328`,.16,1,1306+r))}};a(30,5.8,9.5),a(-29,5.6,8.5);let o=(t,n,r)=>{let a=V(new F(.2,.34,r,8),t,i+r*.5,n);e.push(B(a,`#594c3a`,.15,.9,1320+t));let o=V(new F(.42,.42,.32,10),t,i+r,n);e.push(B(o,`#453a2d`,.12,.8,1321+t))};o(0,35.5,12),o(0,-34,11);let s=V(new F(.16,.26,11,7),4.4,17.85,30.5,.9,.4,Math.PI/2.6);e.push(B(s,`#5e4c35`,.16,.9,1330));let c=V(new F(.15,.24,9,7),-3.8,16.45,-30,.6,-.5,-Math.PI/2.8);e.push(B(c,`#5a4a34`,.16,.9,1331));for(let[t,n,r,i,a,o]of[[0,21.25,35.5,6.5,9.55,24],[0,21.25,35.5,-6.5,9.85,25],[0,20.25,-34,6,9.75,-25]]){let s=i-t,c=a-n,l=o-r,u=new F(.022,.022,Math.hypot(s,c,l),4),d=new E(t+s*.5,n+c*.5,r+l*.5),f=new P().setFromUnitVectors(new E(0,1,0),new E(s,c,l).normalize());u.applyQuaternion(f),u.translate(d.x,d.y,d.z),e.push(B(u,`#3c3a34`,.1,.7,1340))}for(let[t,n]of[[3.4,24.5],[-3.2,-24],[2.9,-36]]){let r=V(new F(.7,.7,1.9,12),t,10.15,n,0,0,Math.PI/2);e.push(B(r,`#4c4439`,.12,.8,1350+t));for(let r of[-1,1]){let i=V(new A(.18,1.5,1.8),t+r*1.05,10,n);e.push(B(i,`#51463a`,.12,.8,1351+r))}let i=V(new A(1,.8,.9),t,9.7,n+1.45);e.push(B(i,`#433b31`,.14,.85,1352))}for(let t of[-48,-22,-8,20,44,50])for(let n of[-1,1]){let r=n*6.9,i=V(new F(.16,.22,.65,8),r,9.57,t);e.push(B(i,`#3f382e`,.12,.9,1360+t));let a=V(new F(.26,.26,.12,8),r,9.93,t);e.push(B(a,`#51463a`,.1,.8,1361+t))}for(let[t,n]of[[-4.6,22],[4.8,22],[-4.8,-20],[4.6,-20],[-2.8,4],[2.2,-6.5]]){let r=V(new F(.12,.2,1,7),t,9.75,n);e.push(B(r,`#4b4437`,.12,.85,1370+t));let i=V(new F(.45,.2,.4,10),t,10.3,n);e.push(B(i,`#554c3e`,.12,.8,1371+n))}for(let t of[-1,1])for(let n=0;n<9;n++){let r=44+n*1.55,i=t*7.5,a=V(new F(.028,.032,.95,5),i,10.2,r,.08*(L(n,t,1)-.5),0,0);if(e.push(B(a,`#4d3b28`,.14,1,1380+n)),n%3!=1){let t=V(new F(.022,.022,1.6,4),i,10.65,r+.75,0,0,0);e.push(B(t,`#4b3927`,.12,1,1390+n))}}for(let t of[-1,1]){let n=V(new F(.3,.34,.7,10),t*5.5,9.75,52,Math.PI/2,0,0);e.push(B(n,`#27302c`,.12,.6,1400+t));for(let n=0;n<4;n++){let r=V(new _(.2,.05,4,8),t*5.4,9.5-n*.32,52.9+n*.1,n%2==0?0:Math.PI/2,0,0);e.push(B(r,`#3a2f25`,.12,1,1410+n))}}let l=V(new F(.28,.34,5,10),0,2.7,-56.5,Math.PI/2,0,0);e.push(B(l,`#4e4437`,.12,.85,1420));let u=V(new be(.62,1.1,9),0,2.7,-59,Math.PI/2,0,0);e.push(B(u,`#7a5c34`,.14,.7,1421));let d=new A(.16,2.9,.9);d.translate(0,1.35,0);let f=[];for(let e=0;e<4;e++){let t=e/4*Math.PI*2,n=d.clone();n.rotateY(t*.2),n.rotateZ(t),n.rotateX(.35),n.translate(0,2.7,-59.2),f.push(n)}for(let t=0;t<f.length;t++)e.push(B(f[t],`#705634`,.16,.8,1422+t));let p=V(new A(.28,4.5,3),0,2,-56.6,.1,.25,.12);e.push(B(p,`#4d443a`,.14,.8,1430));for(let[t,r,i,a,o,s]of[[1.5,9.37,21,3.2,.24,5],[-3,9.4,4.8,2.4,.3,3.4],[4,9.35,-14,3.4,.22,5.5],[-2.5,9.35,-38,2.8,.2,4],[0,9.37,23,2,.25,3.2]]){let c=V(new n(1,9,5),t,r,i,0,0,0,a,o,s);e.push(B(c,`#5a5446`,.12,.15,1440))}for(let e of[-1,1])for(let n=0;n<5;n++){let i=8.8+n*2.1,a=e*5.225,o=V(new _(.35,.055,5,12),a,Jn(i),i,0,Math.PI/2,0);t.push(B(o,`#9d7b42`,.08,.2,1450+n));let s=V(new Oe(.31,12),a,Jn(i),i,0,e>0?Math.PI/2:-Math.PI/2,0);r.push(B(s,`#0c1718`,.06,0,1460+n))}}function Jn(e){return 12.1+(e-8.8)*.02}function Yn(e){let t=[],n=[],r=[],i=Gn(t,!0,11);Gn(t,!1,23),Kn(t,n,r,i),qn(t,n,r);let a=new k;a.name=`TheVerglas`;let o=An(),s=jn(),c=Mn(),l=new O(kn(t),o);l.name=`VerglasHull`;let u=new O(kn(n),s);u.name=`VerglasBrass`;let d=new O(kn(r),c);d.name=`VerglasGlass`,a.add(l,u,d);let f=-290,p=e.getHeight(f,330),m=0,h=-1/0;for(let t=0;t<24;t++){let n=t/24*Math.PI*2,r=f+Math.sin(n)*52,i=330+Math.cos(n)*52,a=f-Math.sin(n)*52,o=330-Math.cos(n)*52,s=e.getHeight(r,i)-e.getHeight(a,o);s>h&&(h=s,m=n)}let g=-Math.atan2(h,104)*.9,_=new P().setFromAxisAngle(new E(0,1,0),m),v=new P().setFromAxisAngle(new E(1,0,0),g),y=new P().setFromAxisAngle(new E(0,0,1),T.degToRad(28));a.position.set(f,p+1.55,330),a.quaternion.copy(_).multiply(v).multiply(y);let b=0;for(let e of[l,u,d])b+=(e.geometry.index?e.geometry.index.count:e.geometry.attributes.position.count)/3;return{group:a,triangles:Math.round(b),materials:{steel:o,brass:s,glass:c}}}function Xn(e,t){let n=700+t*37,r=Wt(n),i=[[0,1],[.04,1.32],[.09,1.12],[.16,.92],[.22,1.18],[.27,.86],[.36,.78],[.44,.82],[.5,1.24],[.55,.76],[.64,.68],[.72,.72],[.77,1.16],[.82,.62],[.9,.56],[.96,.62],[1,.5]],a=(e,r,i)=>{let a=[];for(let o=0;o<10;o++){let s=o/10*Math.PI*2+i,c=r*(.82+.32*L(o+t*13,Math.round(e*8),n+3)+.1*R(e*7+o*.7,t*3.1,n+9)),l=e+(L(o,t,n+11)-.5)*.008;a.push(new E(Math.cos(s)*c,l,Math.sin(s)*c))}return a},o=i.map(([e,n])=>{let r=1-.52*e;return a(e,n*r,e*.55+t*.9)}),s=[],c=[];for(let e of o)for(let t of e)s.push(t.x,t.y,t.z);for(let e=0;e<o.length-1;e++)for(let t=0;t<10;t++){let n=(t+1)%10,r=e*10+t,i=e*10+n,a=(e+1)*10+t,o=(e+1)*10+n;c.push(r,a,i,i,a,o)}let u=o[o.length-1],d=[],f=[],p=.3;for(let e=0;e<10;e++){let r=e/10*Math.PI*2,i=.85+.3*L(e,t,n+21);d.push(new E(Math.cos(r)*p*i,.98,Math.sin(r)*p*i));let a=.16+.08*L(e,t,n+27);f.push(new E(Math.cos(r)*a,.76-.1*L(e,t,n+31),Math.sin(r)*a))}let m=s.length/3;for(let e of u)s.push(e.x,1,e.z);for(let e of d)s.push(e.x,e.y,e.z);for(let e of f)s.push(e.x,e.y,e.z);let h=m+10,g=m+20;for(let e=0;e<10;e++){let t=(e+1)%10,n=m+e,r=m+t,i=h+e,a=h+t;c.push(n,i,a,n,a,r);let o=g+e,s=g+t;c.push(i,o,a,a,o,s)}let _=new D;if(_.setAttribute(`position`,new l(s,3)),_.setIndex(c),_.computeVertexNormals(),tr(_,n),e.push(_),t===1||t===3){let i=.28+r()*.18,a=.32+r()*.22,o=t===1?-1:1,s=(.35+r()*.5)*o,c=(1-.52*i)*.9,l=new F(.08,.22,a,7,4,!0);l.translate(0,a*.5,0),l.rotateZ(o*.72),l.rotateY(s),l.translate(Math.cos(s)*c*o*.7,i,Math.sin(s)*c*o*.7),l.computeVertexNormals(),tr(l,n+5),e.push(l)}}var Zn=new N(`#1a1510`),Qn=new N(`#3a3126`),$n=new N(`#857a63`),er=new N(`#4a2c17`);function tr(e,t){let n=e;n.index&&(n=n.toNonIndexed()),n.deleteAttribute(`uv`);let r=n.attributes.position,i=new Float32Array(r.count*3),a=new N;for(let e=0;e<r.count;e++){let n=r.getX(e),o=r.getY(e),s=r.getZ(e),c=R(n*7+3.1,s*7-1.7,t+3),l=R(o*26,5.2,t+7);a.copy(Zn).lerp(Qn,Math.min(1,o*4)),a.lerp($n,c**3*.55+l**7*.35),a.lerp(er,Math.max(0,.16-o)*1.6);let u=.78+.34*R(n*18,s*18,t+13);i[e*3]=a.r*u,i[e*3+1]=a.g*u,i[e*3+2]=a.b*u}n.setAttribute(`color`,new M(i,3)),n!==e&&(e.deleteAttribute(`uv`),e.deleteAttribute(`uv1`),e.setIndex(null),e.setAttribute(`position`,n.attributes.position),e.setAttribute(`normal`,n.attributes.normal),e.setAttribute(`color`,n.attributes.color))}function nr(e){let t=Wt(4242),n=[{x:420,z:262,r:26,count:5},{x:456,z:286,r:19,count:4},{x:389,z:233,r:22,count:5}],r=[],i=0;for(let a of n)for(let n=0;n<a.count;n++){let n=t()*Math.PI*2,o=a.r*Math.sqrt(t()),s=a.x+Math.cos(n)*o,c=a.z+Math.sin(n)*o;if(e.getHeight(s,c)>-365)continue;let l=5.5+t()*14.5,u=.8+t()*1.5;r.push({x:s,z:c,height:l,radius:u,variant:i%4}),i++}for(;r.length<14;){let e=t()*Math.PI*2,n=18+t()*20,i=420+Math.cos(e)*n,a=260+Math.sin(e)*n;r.push({x:i,z:a,height:5+t()*15,radius:.8+t()*1.5,variant:r.length%4})}return r}function rr(t,n){let r=new k;r.name=`ErebusVentField`;let i=[[],[],[],[]];for(let e=0;e<4;e++)Xn(i[e],e);let a=i.map(e=>kn(e)),o=nr(t),s=Nn();s.side=2,s.envMapIntensity=.28;let c=[[],[],[],[]];for(let e of o)c[e.variant].push(e);let u=0,f=0,p=[],m=Wt(9191),h=[],g=[],_=[],v=[],y=[],b=[],x=new E,ee=new E(0,1,0),S=new P,C=new P,te=new e,ne=new E,w=new E,re=new E;for(let e=0;e<4;e++){let n=c[e];if(n.length===0)continue;let i=new d(a[e],s,n.length);i.name=`VentChimneys${e}`,i.frustumCulled=!1;let o=0;for(let e=0;e<n.length;e++){let r=n[e],a=t.getHeight(r.x,r.z);t.getNormal(r.x,r.z,x),x.lerp(ee,.72).normalize(),S.setFromUnitVectors(ee,x),C.setFromAxisAngle(ee,m()*Math.PI*2),S.multiply(C);let o=.5+r.height*.06;ne.set(r.x,a-o,r.z),w.set(r.radius,r.height,r.radius),te.compose(ne,S,w),i.setMatrixAt(e,te),i.setColorAt(e,new N(.84+m()*.26,.8+m()*.22,.74+m()*.2)),re.set(0,1,0).applyQuaternion(S).multiplyScalar(r.height);let s=r.x+re.x,c=a-o+re.y,l=r.z+re.z;p.push(new E(s,c,l));for(let e=0;e<26;e++){h.push(s+(m()-.5)*r.radius*1.1,c+(m()-.5)*.3,l+(m()-.5)*r.radius*1.1);let e=.9+m()*2.1;g.push(e*(.35+m()*.4),5.5+m()*9.5,e*(.2+m()*.3)),_.push(m()),v.push(.5+m()*1.4)}for(let e=0;e<10;e++)y.push(s+(m()-.5)*r.radius,c+m()*3.5,l+(m()-.5)*r.radius),b.push(m())}i.instanceMatrix.needsUpdate=!0,i.instanceColor&&(i.instanceColor.needsUpdate=!0),r.add(i),f++;let l=a[e].getIndex();o=(l?l.count:a[e].getAttribute(`position`).count)/3*n.length,u+=o}let T=new D;T.setAttribute(`position`,new l(h,3)),T.setAttribute(`aDrift`,new l(g,3)),T.setAttribute(`aSeed`,new l(_,1)),T.setAttribute(`aSize`,new l(v,1)),T.computeBoundingSphere();let ie=new Xe({uniforms:{uTime:n.uTime,uSunColor:n.uSunColor,uWaterDeep:n.uWaterDeep,uScatter:n.uScatter,uWaterAbsorb:n.uWaterAbsorb,uWaterShallow:n.uWaterShallow,uFogDensity:n.uFogDensity,uCaustic:n.uCaustic,uUnderwater:n.uUnderwater,uCameraDepth:n.uCameraDepth,uSeaState:n.uSeaState,uSunDir:n.uSunDir},vertexShader:`
      precision highp float;
      uniform float uTime;
      attribute vec3 aDrift;
      attribute float aSeed;
      attribute float aSize;
      varying float vAlpha;
      void main() {
        float life = fract(uTime * 0.115 + aSeed);
        vec3 p = position;
        p += aDrift * life;
        p.x += sin(uTime * 0.55 + aSeed * 41.0) * 0.45 * life;
        p.z += cos(uTime * 0.47 + aSeed * 57.0) * 0.4 * life;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float grow = 0.65 + 2.6 * life;
        gl_PointSize = clamp(aSize * grow * 520.0 / max(1.0, -mv.z), 2.0, 96.0);
        vAlpha = smoothstep(0.0, 0.14, life) * pow(1.0 - life, 1.4);
      }
    `,fragmentShader:`
      precision highp float;
      ${Tt}
      varying float vAlpha;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        float soft = smoothstep(1.0, 0.15, r);
        float wisp = 0.7 + 0.3 * vnoise(gl_PointCoord * 9.0 + uTime * 0.1);
        vec3 col = mix(vec3(0.12, 0.1, 0.085), vec3(0.28, 0.25, 0.21), r);
        gl_FragColor = vec4(col * wisp, soft * vAlpha * 0.34);
      }
    `,transparent:!0,depthWrite:!1,blending:1}),ae=new ke(T,ie);ae.name=`VentSmoke`,ae.frustumCulled=!1,ae.renderOrder=3,r.add(ae),f++;let oe=new D;oe.setAttribute(`position`,new l(y,3)),oe.setAttribute(`aSeed`,new l(b,1)),oe.computeBoundingSphere();let se=new Xe({uniforms:{uTime:n.uTime,uSunColor:n.uSunColor,uWaterDeep:n.uWaterDeep,uScatter:n.uScatter,uWaterAbsorb:n.uWaterAbsorb,uWaterShallow:n.uWaterShallow,uFogDensity:n.uFogDensity,uCaustic:n.uCaustic,uUnderwater:n.uUnderwater,uCameraDepth:n.uCameraDepth,uSeaState:n.uSeaState,uSunDir:n.uSunDir},vertexShader:`
      precision highp float;
      uniform float uTime;
      attribute float aSeed;
      varying float vFade;
      void main() {
        float life = fract(uTime * 0.27 + aSeed);
        vec3 p = position;
        p.y += life * 2.8;
        p.x += sin(uTime * 1.3 + aSeed * 30.0) * 0.12;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((0.5 + 0.7 * aSeed) * 330.0 / max(1.0, -mv.z), 1.0, 18.0);
        vFade = sin(life * 3.14159) * (0.45 + 0.55 * step(0.55, aSeed));
      }
    `,fragmentShader:`
      precision highp float;
      varying float vFade;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        vec3 col = vec3(0.62, 0.48, 0.28);
        gl_FragColor = vec4(col, smoothstep(1.0, 0.0, r) * vFade * 0.55);
      }
    `,transparent:!0,depthWrite:!1,blending:2}),ce=new ke(oe,se);return ce.name=`VentShimmer`,ce.frustumCulled=!1,ce.renderOrder=4,r.add(ce),f++,{group:r,triangles:u,draws:f,mouths:p}}var ir=[`#c9bda0`,`#d2c7ac`,`#bcae90`,`#d8ceb6`];function ar(e,t,n=5,r=7){let i=new Ie(e.map(([e,t,n])=>new E(e,t,n)),!1,`centripetal`);return new x(i,r,t,n,!1)}function or(e){let t=[],r=[],i=V(new n(1,18,13),0,1.18,4.55,0,0,0,1.08,.78,1.65);t.push(B(i,ir[0],.14,0,31));let a=V(new F(.25,.55,1.9,9),0,.98,6,Math.PI/2,0,0);t.push(B(a,ir[1],.16,0,33));let o=V(new n(.27,8,6),0,.98,6.9,0,0,0,1,.8,1.3);t.push(B(o,ir[2],.12,0,35));for(let e of[-1,1]){let t=V(new n(.24,9,7),e*.86,1.27,5.2);r.push(B(t,`#17100c`,.1,0,37+e))}for(let e of[-1,1]){let n=ar([[e*.72,.82,4.55],[e*.66,.55,5.3],[e*.5,.28,6.15],[e*.26,.2,6.75]],.11,5,9);t.push(B(n,ir[3],.12,0,41+e));for(let n=0;n<12;n++){let r=4.75+n*.17,i=e*(.66-n*.026),a=V(new A(.03,.42,.09),i,.62-n*.005,r,.07,0,e*.06);t.push(B(a,`#8e8066`,.18,0,50+n))}}for(let e=0;e<19;e++){let n=e/18,r=3.75-n*8.7,i=1.08+Math.sin(n*Math.PI)*.16,a=.18-n*.06,o=V(new F(a,a*.92,.42,8),0,i,r,Math.PI/2,0,0);t.push(B(o,ir[e%3],.12,0,60+e));let s=V(new A(.08,.42+a,.13),0,i+.3+a*.5,r,.12,0,0);t.push(B(s,ir[(e+1)%4],.15,0,80+e))}for(let e=0;e<11;e++){let n=e/10,r=2.85-n*6.4,i=2.95-Math.abs(n-.35)*1.35;.95+n*.18;for(let a of[-1,1]){let o=(e===3||e===8)&&a>0,s=a*i*(o?.62:1),c=o?.72:.18,l=r+(o?.18:.5+n*.25),u=ar([[a*.15,1.28,r],[a*i*.72,1.14+.1*n,r+.18],[s,c+.34,l-.1],[s,c,l]],.072+.018*(1-n),5,8);t.push(B(u,ir[(e+ +(a>0))%4],.14,0,100+e*2+a))}}for(let e=0;e<4;e++){let n=-3.6+e*2.2,r=-1.8+e%2*1.3,i=ar([[n,.12,r],[n+.55,.3,r+.25],[n+1.15,.12,r+.75]],.07,4,6);t.push(B(i,ir[e%3],.15,0,140+e))}for(let e of[-1,1]){let r=V(new n(1,12,8),e*2.4,.52,2.15,.1,e*.4,e*.16,.6,.1,1.35);t.push(B(r,ir[2],.14,0,160+e))}let s=V(new F(.1,.16,2.2,7),0,.72,-6.35,Math.PI/2,0,0);t.push(B(s,ir[1],.12,0,170));for(let e of[-1,1]){let r=V(new n(1,10,6),e*.8,.58,-7.5,.1,e*.25,e*.1,1,.06,.62);t.push(B(r,ir[0],.14,0,175+e))}let c=V(new n(1,20,8),0,0,-.4,0,0,0,3.6,.24,5.9);r.push(B(c,`#20120f`,.35,.2,190));let l=V(new n(1,14,7),.4,.2,-1.1,0,0,0,2.3,.42,3.1);r.push(B(l,`#2a1712`,.4,.1,191));let u=Pn(),d=Fn(),f=new k;f.name=`TheFall`;let p=new O(kn(t),u);p.name=`WhaleBones`;let m=new O(kn(r),d);m.name=`WhaleTissue`,f.add(m,p);let h=e.getHeight(-70,300);f.position.set(-70,h+.12,300),f.rotation.set(.035,.72,.04),f.scale.setScalar(.93);let g=0;for(let e of[p,m]){let t=e.geometry;g+=(t.index?t.index.count:t.attributes.position.count)/3}return{group:f,triangles:Math.round(g),draws:2}}function sr(e,t,n,r,i){let a=new _(.15,.032,4,6);a.rotateY(n%2==0?0:Math.PI/2),a.rotateX(Math.PI*.02*(n%3)),a.translate(r,t,i),e.push(B(a,`#3a3126`,.18,1.2,300+n))}function cr(e,t,r){let i=[],a=new k;a.name=`SpawnBuoy`;let o=e.getHeight(0,20),s=.31,c=Math.max(6,Math.min(26,Math.round((.05-o)/s)));for(let e=0;e<c;e++)sr(i,.05-e*s,e,0,20);let l=.05-c*s,u=o+.55;if(l>u){let e=new F(.035,.035,l-u,5,1,!0);e.translate(0,(l+u)*.5,20),i.push(B(e,`#2f2b24`,.14,1.1,330));let t=new _(.15,.032,4,6);t.rotateX(Math.PI/2),t.translate(0,u,20),i.push(B(t,`#3a3126`,.18,1.2,331))}let d=V(new A(2.3,.75,1.6),0,o+.36,20,.05,.3,.04);i.push(B(d,`#2b2925`,.25,1.1,340));for(let e of[-1,1]){let t=V(new _(.22,.07,5,8),0+e*.5,o+.82,20);i.push(B(t,`#3a3126`,.2,1.3,341+e))}let f=V(new n(1,20,13),0,.42,20,0,0,0,1.48,.95,1.48);i.push(B(f,`#b54b22`,.18,.55,350));let p=V(new F(.94,1.28,.85,18),0,1.18,20);i.push(B(p,`#cbc2aa`,.12,.25,351));let m=V(new F(1.34,1.28,.16,18),0,1.63,20);i.push(B(m,`#7a6c55`,.16,.4,352));for(let e of[-1,1]){let t=V(new _(1.44,.09,5,18),0,.48+e*.16,20,Math.PI/2,0,0);i.push(B(t,`#3b342b`,.14,1,353+e))}for(let[e,t]of[[-1,-1],[1,-1],[-1,1],[1,1]]){let n=new F(.045,.07,1.3499999999999999,6);n.rotateZ(e*.11),n.rotateX(-t*.11),n.translate(0+e*.52,2.225,20+t*.52),i.push(B(n,`#4a4133`,.16,1.1,360+e*2+t))}for(let[e,t]of[[2,.66],[2.62,.55]]){let n=V(new _(t,.033,4,16),0,e,20,Math.PI/2,0,0);i.push(B(n,`#443a2c`,.14,1,370+e))}let h=V(new F(.58,.52,.12,14),0,2.93,20);i.push(B(h,`#4f4537`,.14,.9,380));let g=V(new F(.035,.05,1,6),0,3.5,20);i.push(B(g,`#3f382c`,.14,1,381));for(let e of[.2,Math.PI/2+.2]){let t=V(new A(.5,.42,.025),0,3.9,20,0,e,.08);i.push(B(t,`#8b8878`,.1,.4,382))}for(let e=0;e<4;e++){let t=e/4*Math.PI*2+.4,n=V(new F(.018,.018,.44,4),0+Math.cos(t)*.3,3.18,20+Math.sin(t)*.3,Math.cos(t)*.15,0,Math.sin(t)*.15);i.push(B(n,`#332d24`,.12,1,390+e))}let v=new O(kn(i),t);v.name=`BuoyBody`;let y=new n(.24,12,8);y.translate(0,3.18,20);let b=new O(y,r);b.name=`BuoyLight`,a.add(v,b);let x=0;for(let e of[v,b])x+=(e.geometry.index?e.geometry.index.count:e.geometry.attributes.position.count)/3;return{group:a,triangles:Math.round(x),draws:2,position:new E(0,0,20)}}function lr(){let e=[],t=[],n=[];Wt(8123);for(let r of[{x:2580,depth:420,height:98,colour:`#203138`,base:-95,offset:0},{x:2870,depth:520,height:138,colour:`#263b40`,base:-110,offset:1.7},{x:3240,depth:640,height:82,colour:`#2d4448`,base:-120,offset:3.4}]){let i=e.length/3,a=new N(r.colour);for(let n=0;n<=150;n++){let i=-1650+n/150*3500,o=.5+.34*R(i*.0024+r.offset,1.7,51)+.16*R(i*.011+r.offset,4.9,87),s=.24+.76*(.5+.5*Math.sin(i*.0019+r.offset+Math.sin(i*7e-4)*1.4))**1.4,c=r.height*(.28+.9*s)*(.7+.6*o),l=r.x+170*(R(i*.0017,r.offset,17)-.5),u=l-40-90*R(i*.006,8.1,29);e.push(l,r.base,i),e.push(u,r.base+c,i),e.push(u+r.depth,r.base+c*.62,i);let d=.74+.4*R(i*.004,r.offset,61),f=a.clone().multiplyScalar(d*1.14),p=a.clone().multiplyScalar(.58);t.push(p.r,p.g,p.b,f.r,f.g,f.b,f.r*.92,f.g*.92,f.b*.92)}for(let e=0;e<150;e++){let t=i+e*3,r=t+1,a=t+2,o=t+3,s=t+4,c=t+5;n.push(t,o,r,r,o,s),n.push(r,s,a,a,s,c)}}let r=new D;r.setAttribute(`position`,new l(e,3)),r.setAttribute(`color`,new l(t,3)),r.setIndex(n),r.computeVertexNormals(),r.computeBoundingSphere();let i=new j({color:0xffffff,vertexColors:!0,roughness:1,metalness:0,envMapIntensity:.25,side:2,fog:!0}),a=new O(r,i);return a.name=`EastCoast`,a.frustumCulled=!0,{mesh:a,triangles:Math.round(n.length/3),draws:1}}function ur(e,t){let r=[],i=e.getHeight(606,517),a=V(new F(.78,.82,2.85,16,1),0,.8,0,0,0,Math.PI/2);r.push(B(a,`#3d3a31`,.22,1.1,501));for(let e of[-.95,.95]){let t=V(new _(.81,.045,5,16),e,.8,0,0,Math.PI/2,0);r.push(B(t,`#2c2922`,.18,1.3,502+e))}let o=V(new F(.62,.78,.3,16),1.55,.8,0,0,0,Math.PI/2);r.push(B(o,`#46443a`,.18,1,510));let s=V(new F(.2,.26,.34,10),1.78,.8,0,0,0,Math.PI/2);r.push(B(s,`#645d4c`,.2,.4,511));let c=V(new n(.17,8,6),1.96,.8,0);r.push(B(c,`#7c725d`,.12,.2,512));for(let e=0;e<4;e++){let t=e/4*Math.PI*2,n=V(new A(.07,1.2,.58),-1.22,.8+Math.cos(t)*.6,Math.sin(t)*.6,t,0,0);r.push(B(n,`#363228`,.2,1.2,520+e))}let l=V(new _(.72,.06,5,14),-1.38,.8,0,0,Math.PI/2,0);r.push(B(l,`#302c23`,.16,1.2,530));for(let e of[-1,1]){let t=V(new _(.13,.04,4,6),.1,.8+e*.84,0);r.push(B(t,`#413a2c`,.15,1,540+e))}let u=new O(kn(r),t);u.name=`DepthCharge`,u.position.set(606,i+.1,517),u.rotation.set(.08,-.62,.13);let d=0,f=u.geometry;return d=(f.index?f.index.count:f.attributes.position.count)/3,{mesh:u,triangles:Math.round(d),draws:1}}var dr=class{group=new k;anchors=[];builds=[];triangles;draws;materials=new Set;constructor(e,t){this.group.name=`Landmarks`;let n=Yn(t);this.group.add(n.group),this.builds.push({name:`wreck`,triangles:n.triangles,draws:n.group.children.length}),this.track(n.materials.steel,n.materials.brass,n.materials.glass);let r=rr(t,e);this.group.add(r.group),this.builds.push({name:`vents`,triangles:r.triangles,draws:r.draws});let i=or(t);this.group.add(i.group),this.builds.push({name:`whalefall`,triangles:i.triangles,draws:i.draws}),i.group.traverse(e=>{if(e instanceof O){let t=e.material;Array.isArray(t)?t.forEach(e=>this.materials.add(e)):this.materials.add(t)}});let a=new j({color:new N(`#ffe2b0`),emissive:new N(`#ff9e45`),emissiveIntensity:5.5,roughness:.24,metalness:.08,toneMapped:!0});this.materials.add(a);let o=cr(t,n.materials.steel,a);this.group.add(o.group),this.builds.push({name:`buoy`,triangles:o.triangles,draws:o.draws});let s=lr();this.group.add(s.mesh),this.builds.push({name:`coast`,triangles:s.triangles,draws:s.draws}),this.materials.add(s.mesh.material);let c=ur(t,n.materials.steel);this.group.add(c.mesh),this.builds.push({name:`depthcharge`,triangles:c.triangles,draws:c.draws}),r.group.traverse(e=>{if(e instanceof O||e instanceof ke){let t=e.material;Array.isArray(t)?t.forEach(e=>this.materials.add(e)):this.materials.add(t)}});for(let e of Object.values(I))this.anchors.push({id:e.id,name:e.name,x:e.x,z:e.z,groundY:t.getHeight(e.x,e.z),radius:e.radius});this.anchors.push({id:`buoy`,name:`Departure Buoy`,x:0,z:20,groundY:t.getHeight(0,20),radius:14}),this.triangles=this.builds.reduce((e,t)=>e+t.triangles,0),this.draws=this.builds.reduce((e,t)=>e+t.draws,0)}track(...e){for(let t of e)this.materials.add(t)}init(e){return Promise.resolve()}update(e){}setQuality(e){let t=this.group.getObjectByName(`EastCoast`);t&&(t.visible=e.tier!==`battery`)}anchor(e){return this.anchors.find(t=>t.id===e)}dispose(){this.group.traverse(e=>{(e instanceof O||e instanceof ke)&&e.geometry.dispose()});for(let e of this.materials)e.dispose();this.materials.clear(),this.group.clear()}},fr=[{anchor:`wreck`,count:58,radius:104,minScale:.45,maxScale:3.6,smallBias:.44},{anchor:`whales`,count:38,radius:92,minScale:.4,maxScale:2.3,smallBias:.58},{anchor:`reef`,count:44,radius:125,minScale:.35,maxScale:2.1,smallBias:.66},{anchor:`vents`,count:26,radius:78,minScale:.4,maxScale:2.6,smallBias:.55},{anchor:`trench`,count:22,radius:115,minScale:.5,maxScale:2.9,smallBias:.5},{anchor:`kelp`,count:30,radius:110,minScale:.38,maxScale:2.6,smallBias:.62},{anchor:`plain`,count:12,radius:140,minScale:.3,maxScale:1.2,smallBias:.82},{anchor:`spawn`,count:10,radius:80,minScale:.3,maxScale:1.4,smallBias:.8}];function pr(e,t){let n=new ee(1,e),r=n.attributes.position,i=.9+Wt(t)()*.3;for(let e=0;e<r.count;e++){let n=r.getX(e),a=r.getY(e),o=r.getZ(e),s=L(Math.round(n*4096),Math.round(o*4096),t),c=L(Math.round(a*4096),Math.round(n*2048),t+17),l=R(n*1.7+3.2,o*1.7-1.4,t+3),u=R(n*4.1-a*2.2,o*4.1+a*1.7,t+9),d=.76+.5*l+.22*u,f=n*d*(.9+.22*s),p=a*d*i,m=o*d*(.9+.22*c);p<-.46&&(p=-.46-(p+.46)*.12),p<-.52&&(p=-.52),R(f*3.3+p*1.9,m*3.3-p*1.1,t+23)>.78&&(f*=.82,m*=.88),r.setXYZ(e,f,p,m)}n.computeVertexNormals(),n.computeBoundingBox();let a=n.boundingBox?n.boundingBox.min.y:-.6;B(n,`#575247`,.3,.16,t+1);let o=n.attributes.color,s=n.attributes.normal,c=new N(`#332f2a`),l=new N(`#6d6352`),u=new N;for(let e=0;e<o.count;e++){let n=s.getY(e),i=r.getX(e),a=r.getZ(e),d=R(i*5+a*1.7,n*4.3,t+31),f=(1-Math.abs(R(i*2.3+a*.9,a*2.3-n*1.4,t+37)*2-1))**4;u.setRGB(o.getX(e),o.getY(e),o.getZ(e)),u.lerp(c,.28+.4*f),u.lerp(l,Math.max(0,n)*(.24+.26*d)),u.multiplyScalar(.7+.34*(n*.5+.5)+.16*d),o.setXYZ(e,u.r,u.g,u.b)}return{geometry:n,triangles:(n.index?n.index.count:n.attributes.position.count)/3,minY:a}}var mr=class{group=new k;triangles;instances;draws;constructor(t,n={}){let r=n.seed??60617;this.group.name=`RockScatter`;let i=[pr(2,r+3),pr(2,r+19),pr(1,r+41)],a=Nn();a.flatShading=!0,a.envMapIntensity=.28,a.needsUpdate=!0;let o=[[],[],[]],s=[[],[],[]],c=Wt(r),l=new Map(t.anchors.map(e=>[e.id,e])),u=new E(0,1,0),f=new E,p=new P,m=new P,h=new E(0,1,0),g=new E,_=new E,v=new e,y=new N;for(let e of fr){let n=l.get(e.anchor);if(n)for(let r=0;r<e.count;r++){let r=n.x,a=n.z;for(let i=0;i<3;i++){let i=c()*Math.PI*2,o=e.radius*c()**.62;if(r=n.x+Math.cos(i)*o,a=n.z+Math.sin(i)*o,t.getHeight(r,a)<-4)break}t.getNormal(r,a,f),p.setFromUnitVectors(u,f),m.setFromAxisAngle(h,c()*Math.PI*2),p.multiply(m);let l=e.minScale+(e.maxScale-e.minScale)*c()**1.7,d=l*(.58+c()*.36),b=l*(.82+c()*.3),x=l*(.82+c()*.3),ee=c()<e.smallBias?2:c()<.58?0:1,S=t.getHeight(r,a);g.set(r,S-i[ee].minY*d-.14*d,a),_.set(b,d,x),v.compose(g,p,_),o[ee].push(v.clone());let C=.62+c()*.42;y.setRGB(C*(.96+c()*.08),C*(.94+c()*.07),C*(.88+c()*.1)),s[ee].push(y.clone())}}let b=0,x=0;for(let e=0;e<3;e++){let t=o[e];if(t.length===0)continue;let n=new d(i[e].geometry,a,t.length);n.name=`Rocks${e}`,n.frustumCulled=!1;for(let r=0;r<t.length;r++)n.setMatrixAt(r,t[r]),n.setColorAt(r,s[e][r]);n.instanceMatrix.needsUpdate=!0,n.instanceColor&&(n.instanceColor.needsUpdate=!0),b+=t.length,x+=i[e].triangles*t.length,this.group.add(n)}this.instances=b,this.triangles=Math.round(x),this.draws=this.group.children.length}init(){return Promise.resolve()}update(e){}setQuality(e){for(let t of this.group.children){let n=t.material;n.envMapIntensity=e.tier===`battery`?.16:.28}}dispose(){let e=new Set;this.group.traverse(t=>{(t instanceof O||t instanceof ke||t instanceof d)&&(t.geometry.dispose(),e.add(t.material))});for(let t of e)t.dispose();this.group.clear()}},hr=`// -----------------------------------------------------------------------------
// ABYSSAL life shading — shared helpers.
// Included AFTER WATER_COMMON_GLSL, which provides uTime, uSunDir, uSunColor,
// uWaterDeep, uWaterShallow, uWaterAbsorb, uScatter, uFogDensity, uCaustic,
// uUnderwater, uCameraDepth, uSeaState, waterFog(), caustic(), fbm(), etc.
// -----------------------------------------------------------------------------

uniform vec3 uSubPos;
uniform vec3 uSubVel;
uniform vec3 uSubForward;
uniform float uSubThrottle;
uniform float uLifeFlood; // 0..1, driven from the floodlight state

float lifeSat(float x) { return clamp(x, 0.0, 1.0); }

// How much of the surface sun survives at this depth (red is gone first in
// the real world; this scalar drives the green/blue transmitted key).
float lifeSunVis(float depth) {
  return exp(-max(depth, 0.0) / 52.0);
}

// Cold-depth-graded hemispheric fill. No neutral white anywhere below water.
vec3 lifeAmbient(vec3 N, float depth) {
  vec3 deep = uWaterDeep * (1.55 + 0.55 * exp(-depth / 85.0));
  vec3 shallow = uScatter * (0.72 + 0.5 * exp(-depth / 45.0));
  vec3 c = mix(deep, shallow, exp(-depth / 62.0));
  float hemi = 0.55 + 0.45 * clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
  return c * hemi;
}

// Analytic stand-in for the two forward floodlights. The engine exposes the
// real spot lights; this is the light they cast on life, not a new light.
// Returns diffuse irradiance; writes a specular lobe for wet surfaces.
float lifeSubLamp(vec3 wp, vec3 N, out vec3 spec) {
  vec3 rel = wp - uSubPos;
  float d = length(rel);
  vec3 V = normalize(cameraPosition - wp);
  if (d < 0.002) {
    spec = vec3(0.0);
    return 0.0;
  }
  vec3 L = rel / d;
  vec3 F = normalize(uSubForward);
  float fwd = dot(L, F);
  float cone = smoothstep(0.28, 0.86, fwd);
  // Four forward floods on the boat reach roughly 60 m; the analytic term is
  // deliberately long-legged so a whale pass at 30 m still reads.
  float fall = smoothstep(120.0, 2.0, d) / (1.0 + d * d * 0.0045);
  float ndl = clamp(dot(N, -L), 0.0, 1.0) * 0.8 + 0.2;
  float sp = pow(max(dot(reflect(L, N), V), 0.0), 26.0);
  spec = vec3(sp) * cone * fall;
  return cone * fall * ndl * uLifeFlood * 3.4;
}

// Caustic light on upward faces. Deliberately capped below 52 m: below that
// only the boat's lamps and bioluminescence exist.
vec3 lifeCaustic(vec3 wp, vec3 N, float depth, float strength) {
  if (depth > 52.0) return vec3(0.0);
  vec3 c = caustic(wp.xz * 1.22, uTime);
  float mask = clamp(N.y * 0.85 + 0.15, 0.0, 1.0);
  return uSunColor * c * mask * causticIntensity(depth) * strength;
}

// Thin-film iridescence for sardine flanks and squid skin.
vec3 lifeThinFilm(vec3 N, vec3 V, vec3 seed, float amount) {
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float f = pow(1.0 - ndv, 2.4);
  vec3 film = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + ndv * 1.7 + seed.r * 0.37));
  return film * f * amount;
}

vec3 finishLife(vec3 col, vec3 wp) {
  return waterFog(col, length(cameraPosition - wp), wp);
}

// Kelp / blade translucency: looking toward the sun through a thin sheet.
vec3 lifeTransmission(vec3 N, vec3 V, vec3 sunDir, float depth, vec3 tint) {
  float back = pow(max(dot(-V, sunDir), 0.0), 2.4);
  float through = 0.35 + 0.65 * abs(dot(N, V));
  return tint * back * through * lifeSunVis(depth);
}
`;function gr(e){return{uniforms:e,uFlood:{value:.35}}}function _r(e,t={}){let n=e.uniforms;return{uTime:n.uTime,uSunDir:n.uSunDir,uSunColor:n.uSunColor,uWaterDeep:n.uWaterDeep,uWaterShallow:n.uWaterShallow,uWaterAbsorb:n.uWaterAbsorb,uScatter:n.uScatter,uFogDensity:n.uFogDensity,uCaustic:n.uCaustic,uUnderwater:n.uUnderwater,uCameraDepth:n.uCameraDepth,uSeaState:n.uSeaState,uSubPos:n.uSubPos,uSubVel:n.uSubVel,uSubForward:n.uSubForward,uSubThrottle:n.uSubThrottle,uLifeFlood:e.uFlood,...t}}function vr(e){return`precision highp float;
${Tt}
${hr}
${e}`}function H(e,t){return new Xe({uniforms:_r(e,t.uniforms??{}),vertexShader:t.vertexShader,fragmentShader:vr(t.fragmentBody),side:t.side??0,transparent:t.transparent??!1,depthWrite:t.depthWrite??!0,depthTest:t.depthTest??!0,blending:t.blending??1,fog:!1,vertexColors:!1})}function yr(e){let t=e>>>0||0x9e3779b9,n=()=>(t^=t<<13,t^=t>>>17,t^=t<<5,(t>>>0)/4294967296);return{next:n,range:(e,t)=>e+n()*(t-e),int:(e,t)=>Math.floor(e+n()*(t-e)),chance:e=>n()<e,sign:()=>n()<.5?-1:1,gauss:()=>(n()+n()+n()+n()-2)*.8165}}function br(e,t,n,r){let i=e-n,a=t-r,o=Math.hypot(i,a),s=.55+.45*Math.sin(Math.atan2(a,i)*3+o*.045+1.7),c=.55+.45*Math.sin(i*.037+a*.023+4.2);return T.clamp(s*.7+c*.3-o/210,0,1)}function xr(e,t,n,r,i=1.4){let a=e(t+i,n)-e(t-i,n),o=e(t,n+i)-e(t,n-i);return r.set(-a/(2*i),1,-o/(2*i)).normalize()}function Sr(e,t,n,r=1.4){let i=e(t+r,n)-e(t-r,n),a=e(t,n+r)-e(t,n-r);return Math.hypot(i,a)/(2*r)}var Cr=new N;function wr(e,t){let n=e.attributes.position,r=new Float32Array(n.count*3);for(let e=0;e<n.count;e++){let i=typeof t==`function`?t(n.getX(e),n.getY(e),n.getZ(e)):t;Cr.set(i),r[e*3]=Cr.r,r[e*3+1]=Cr.g,r[e*3+2]=Cr.b}e.setAttribute(`aCol`,new M(r,3))}function Tr(e,t,n,r){if(e.getAttribute(t))return;let i=e.getAttribute(`position`).count,a=new Float32Array(i*n);for(let e=0;e<i;e++)for(let t=0;t<n;t++)a[e*n+t]=r[t];e.setAttribute(t,new M(a,n))}function U(e){let t=[],n=0,r=new Set([`position`,`normal`,`uv`,`aCol`,`aPart`]);for(let i of e){let e=i.geo.index?i.geo.toNonIndexed():i.geo.clone();e===i.geo&&(e=i.geo.clone());let a=e.getAttribute(`position`);if(a){if(Tr(e,`normal`,3,[0,1,0,0]),Tr(e,`uv`,2,[0,0,0,0]),Tr(e,`aCol`,3,[1,1,1,0]),Tr(e,`aPart`,1,[0,0,0,0]),i.color!=null){let t=e.getAttribute(`aCol`);Cr.set(i.color);for(let e=0;e<t.count;e++)t.setXYZ(e,t.getX(e)*Cr.r,t.getY(e)*Cr.g,t.getZ(e)*Cr.b)}if(i.part!=null){let t=e.getAttribute(`aPart`);for(let e=0;e<t.count;e++)t.setX(e,i.part)}for(let t of Object.keys(e.attributes))r.add(t);n+=a.count,t.push(e),i.keepSource||i.geo.dispose()}}let i=new D;for(let e of r){let r=t.find(t=>t.getAttribute(e));if(!r)continue;let a=r.getAttribute(e).itemSize,o=new Float32Array(n*a),s=0;for(let n of t){let t=n.getAttribute(e);if(t){let e=t.array;o.set(e,s),s+=t.count*a}else s+=n.getAttribute(`position`).count*a}i.setAttribute(e,new M(o,a))}for(let e of t)e.dispose();return i.computeBoundingSphere(),i}var Er=new E,Dr=new E,Or=new P,kr=new E(0,1,0),Ar=new e,jr=new E,Mr=new E,Nr=new E;function Pr(e){let{points:t,widths:n}=e,r=t.length,i=[],a=[],o=[],s=[],c=new N,u=new E,d=new E,f=new P;for(let l=0;l<r;l++){let p=l/(r-1),m=t[l],h=n[l],g=Math.sin(p*17+(e.twist??0))*h*.12;u.subVectors(t[Math.min(r-1,l+1)],t[Math.max(0,l-1)]).normalize(),d.copy(e.side).addScaledVector(u,-e.side.dot(u)),d.lengthSq()<1e-8&&d.set(0,1,0).addScaledVector(u,-u.y),d.lengthSq()<1e-8&&d.set(1,0,0).addScaledVector(u,-u.x),d.normalize();let _=(e.twistAngle??0)*p+g*.8;if(_!==0&&(f.setFromAxisAngle(u,_),d.applyQuaternion(f)),i.push(m.x-d.x*h,m.y-d.y*h,m.z-d.z*h,m.x+d.x*h,m.y+d.y*h,m.z+d.z*h),a.push(0,p,1,p),c.set(e.color(p)),o.push(c.r,c.g,c.b,c.r,c.g,c.b),l<r-1){let e=l*2;s.push(e,e+1,e+2,e+1,e+3,e+2)}}let p=new D;return p.setAttribute(`position`,new l(i,3)),p.setAttribute(`uv`,new l(a,2)),p.setAttribute(`aCol`,new l(o,3)),p.setIndex(s),p.computeVertexNormals(),p}function Fr(e){let{points:t,radii:n}=e,r=e.radial??5,i=t.length,a=[],o=[],s=[],c=[],u=new N,d=new E,f=new E,p=new E;for(let c=0;c<i;c++){let l=c/(i-1),m=t[c];d.copy(t[Math.min(i-1,c+1)]).sub(t[Math.max(0,c-1)]).normalize(),Math.abs(d.y)>.94?f.set(1,0,0):f.set(0,1,0),f.crossVectors(d,f).normalize(),p.crossVectors(f,d).normalize();for(let t=0;t<=r;t++){let i=t/r*Math.PI*2,d=Math.cos(i),h=Math.sin(i),g=n[c];a.push(m.x+f.x*d*g+p.x*h*g,m.y+f.y*d*g+p.y*h*g,m.z+f.z*d*g+p.z*h*g),o.push(t/r,l),u.set(e.color?e.color(l,i):`#ffffff`),s.push(u.r,u.g,u.b)}}for(let e=0;e<i-1;e++)for(let t=0;t<r;t++){let n=e*(r+1)+t,i=n+r+1;c.push(n,i,n+1,n+1,i,i+1)}let m=new D;return m.setAttribute(`position`,new l(a,3)),m.setAttribute(`uv`,new l(o,2)),m.setAttribute(`aCol`,new l(s,3)),m.setIndex(c),m.computeVertexNormals(),m}function Ir(e){let t=e.radial??6,n=e.sections,r=n.length,i=[],a=[],o=[],s=[],c=new N;for(let s=0;s<r;s++){let l=n[s],u=s/(r-1),d=l.cx??0,f=l.cy??0;for(let n=0;n<=t;n++){let r=n/t*Math.PI*2,s=Math.cos(r),p=Math.sin(r),m=d+s*l.rx,h=f+p*l.ry;i.push(m,h,l.z),a.push(n/t,u),c.set(e.color(u,r,m,h,l.z)),o.push(c.r,c.g,c.b)}}for(let e=0;e<r-1;e++)for(let n=0;n<t;n++){let r=e*(t+1)+n,i=r+t+1;s.push(r,i,r+1,r+1,i,i+1)}if(e.capStart){let r=n[0],l=i.length/3,u=r.cx??0,d=r.cy??0;i.push(u,d,r.z),a.push(.5,0),c.set(e.color(0,0,u,d,r.z)),o.push(c.r,c.g,c.b);for(let e=0;e<t;e++)s.push(l,e+1,e)}if(e.capEnd){let l=n[r-1],u=i.length/3,d=l.cx??0,f=l.cy??0,p=(r-1)*(t+1);i.push(d,f,l.z),a.push(.5,1),c.set(e.color(1,0,d,f,l.z)),o.push(c.r,c.g,c.b);for(let e=0;e<t;e++)s.push(u,p+e,p+e+1)}let u=new D;return u.setAttribute(`position`,new l(i,3)),u.setAttribute(`uv`,new l(a,2)),u.setAttribute(`aCol`,new l(o,3)),u.setIndex(s),u.computeVertexNormals(),u}function Lr(e){let t=e.thickness??.015,n=e.outline,r=n.length,i=[],a=[],o=[],s=new N(e.color??`#ffffff`),c=[],u=-t*.5,d=t*.5;for(let e of[u,d])for(let[t,r]of n)i.push(t,r,e),a.push(t,r),o.push(s.r,s.g,s.b);for(let e=1;e<r-1;e++)c.push(0,e,e+1),c.push(r,r+e+1,r+e);for(let e=0;e<r;e++){let t=(e+1)%r;c.push(e,r+e,t,t,r+e,r+t)}let f=new D;return f.setAttribute(`position`,new l(i,3)),f.setAttribute(`uv`,new l(a,2)),f.setAttribute(`aCol`,new l(o,3)),f.setIndex(c),f.computeVertexNormals(),e.normalAxis===`y`?f.rotateX(-Math.PI/2):e.normalAxis===`x`&&f.rotateY(-Math.PI/2),f}function Rr(e,t=1){let n=yr(e),r=new ee(t,1),i=r.attributes.position;for(let e=0;e<i.count;e++){let t=i.getX(e),r=i.getY(e),a=i.getZ(e),o=.78+n.next()*.36;i.setXYZ(e,t*o*1.18,r*o*.62,a*o)}return r.computeVertexNormals(),r}function zr(e,t,n,r){let i=new d(e,t,n);i.name=r,i.frustumCulled=!1,i.matrixAutoUpdate=!1,i.instanceMatrix.setUsage(S);let a=i.instanceMatrix.array;for(let e=0;e<n;e++)a[e*16]=1,a[e*16+5]=1,a[e*16+10]=1,a[e*16+15]=1;return i}function Br(e,t,n,r,i,a,o,s){Or.setFromAxisAngle(kr,a),s&&Or.premultiply(s),Er.set(n,r,i),Dr.set(o,o,o),Ar.compose(Er,Or,Dr),e.setMatrixAt(t,Ar)}function Vr(e){e.instanceMatrix.needsUpdate=!0,e.computeBoundingSphere()}function Hr(e,t,n,r=1){Er.copy(t).normalize(),Dr.set(0,1,0),Math.abs(Er.y)>.94&&Dr.set(1,0,0),jr.crossVectors(Dr,Er).normalize(),Mr.crossVectors(Er,jr).normalize(),n.makeBasis(jr,Mr,Er),Nr.set(r,r,r),n.scale(Nr),n.setPosition(e)}var W={kelpVert:`precision highp float;

// Giant kelp / bull kelp. Geometry is a whole clump: stipe, gas bladders and
// 8 leaf ribbons. One instance is one stalk. Sway is applied in world space so
// all fronds lean with the same current, with per-stalk phase and height.
uniform float uTime;

attribute float aPhase;
attribute float aHeight;
attribute vec3 aTint;
attribute vec3 aCol;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vCol;
varying vec3 vTint;
varying vec2 vUv;
varying float vHeight;

void main() {
  vec4 world = instanceMatrix * vec4(position, 1.0);
  vec3 origin = instanceMatrix[3].xyz;
  float h = clamp(position.y / max(aHeight, 0.001), 0.0, 1.0);

  // two-frequency current, plus a slow cross-current. Height squared so the
  // holdfast is rigid and the canopy travels.
  float t = uTime;
  float ph = aPhase + dot(origin.xz, vec2(0.071, 0.047));
  vec2 current = normalize(vec2(0.82, 0.34));
  float a1 = sin(t * 0.27 + ph) + 0.42 * sin(t * 0.105 + ph * 1.7);
  float a2 = cos(t * 0.205 + ph * 0.8) + 0.38 * sin(t * 0.068 + ph * 2.1);
  vec2 sway = current * a1 * 0.70 + vec2(-current.y, current.x) * a2 * 0.38;
  float amp = pow(h, 1.72) * 2.5;
  world.xz += sway * amp;
  world.y -= dot(sway, sway) * amp * 0.045;

  // fine blade flutter, strongest at the tip
  world.x += sin(t * 1.05 + ph * 3.1 + position.y * 0.8) * 0.055 * h;
  world.z += cos(t * 0.91 + ph * 2.6 + position.y * 0.7) * 0.045 * h;

  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vCol = aCol;
  vTint = aTint;
  vUv = uv;
  vHeight = h;

  gl_Position = projectionMatrix * viewMatrix * world;
}
`,kelpFrag:`precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vCol;
varying vec3 vTint;
varying vec2 vUv;
varying float vHeight;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);
  float dist = length(cameraPosition - vWorld);

  vec3 albedo = vCol * vTint;
  albedo *= 0.82 + 0.30 * vnoise(vUv * vec2(9.0, 31.0));

  // serrated / torn frond edge. Geometry already tapers; this only nibbles.
  float edge = smoothstep(0.0, 0.13, vUv.x) * smoothstep(1.0, 0.87, vUv.x);
  float nibble = vnoise(vec2(vUv.y * 46.0, vUv.x * 7.0 + 3.7));
  if (edge < 0.42 && nibble > 0.62) discard;

  float sunV = lifeSunVis(depth);
  float ndl = dot(N, uSunDir);
  float wrap = max((ndl + 0.5) / 1.5, 0.0);
  vec3 ambient = lifeAmbient(N, depth);
  vec3 sun = uSunColor * sunV * wrap * 0.42;

  vec3 col = albedo * (ambient * 1.10 + sun);
  col += albedo * lifeTransmission(N, V, uSunDir, depth, vec3(0.42, 0.55, 0.18)) * 0.34;

  // wet rim on the stipe / bladder catches the last light
  float ndv = max(dot(N, V), 0.0);
  col += uSunColor * pow(1.0 - ndv, 4.0) * sunV * 0.10;
  col += albedo * vec3(0.045, 0.07, 0.035) * (1.0 - vHeight);

  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * vec3(1.0, 0.92, 0.78) * 1.15;
  col += spec * uSunColor * 0.16;

  // a whisper of shallow-water caustics on the highest fronds
  col += albedo * lifeCaustic(vWorld, N, depth, 0.10);

  // thinning at distance keeps the canopy from becoming a wall of aliasing
  float fade = smoothstep(220.0, 150.0, dist) * 0.25 + 0.75;
  col *= fade;

  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}
`,grassVert:`precision highp float;

uniform float uTime;

attribute float aPhase;
attribute float aHeight;
attribute vec3 aTint;
attribute vec3 aCol;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vCol;
varying vec3 vTint;
varying vec2 vUv;

void main() {
  vec4 world = instanceMatrix * vec4(position, 1.0);
  vec3 origin = instanceMatrix[3].xyz;
  float h = clamp(position.y / max(aHeight, 0.001), 0.0, 1.0);
  float ph = aPhase + origin.x * 0.13 + origin.z * 0.09;
  float bend = sin(uTime * 0.9 + ph) * 0.16 + sin(uTime * 1.7 + ph * 2.2) * 0.05;
  world.x += bend * h * h;
  world.z += cos(uTime * 0.7 + ph * 1.3) * 0.11 * h * h;
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vCol = aCol;
  vTint = aTint;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,grassFrag:`precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vCol;
varying vec3 vTint;
varying vec2 vUv;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  // grass blades are seen at grazing angles: bias toward the vertical normal
  N = normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.35));
  vec3 albedo = vCol * vTint;
  albedo *= 0.8 + 0.4 * vnoise(vec2(vUv.y * 22.0, vUv.x * 4.0));

  float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
  if (edge < 0.35) discard;

  float sunV = lifeSunVis(depth);
  vec3 ambient = lifeAmbient(N, depth);
  float wrap = max((dot(N, uSunDir) + 0.6) / 1.6, 0.0);
  vec3 col = albedo * (ambient * 1.15 + uSunColor * sunV * wrap * 0.65);
  col += albedo * lifeTransmission(N, V, uSunDir, depth, vec3(0.62, 0.78, 0.3)) * 1.1;
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.2;
  col += albedo * lifeCaustic(vWorld, N, depth, 0.7);
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}
`,fishVert:`precision highp float;

uniform float uTime;

uniform vec3 uSchoolCenter;
uniform vec3 uSchoolRight;
uniform vec3 uSchoolUp;
uniform vec3 uSchoolForward;

attribute vec3 aOffset;
attribute float aPhase;
attribute float aSpeed;
attribute float aFishScale;
attribute float aYaw;
attribute vec3 aTint;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vTint;
varying vec3 vLocal;
varying float vTail;
varying float vPhase;

void main() {
  // body bend: anchored at the nose, quadratic toward the caudal fin
  float tail = clamp(-position.z * 2.0, 0.0, 1.0);
  float swim = sin(uTime * aSpeed + aPhase + position.z * 5.2);
  vec3 p = position;
  p.x += swim * (0.008 + 0.085 * tail * tail);
  p.y += sin(uTime * aSpeed * 0.47 + aPhase * 1.3) * 0.006 * tail;

  // gentle holding-station wander inside the school
  vec3 off = aOffset;
  off.x += sin(uTime * 0.55 + aPhase * 2.1) * 0.035;
  off.y += sin(uTime * 0.44 + aPhase * 1.7) * 0.025;

  float cy = cos(aYaw);
  float sy = sin(aYaw);
  vec3 rp = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy) * aFishScale;
  vec3 rn = vec3(normal.x * cy + normal.z * sy, normal.y, -normal.x * sy + normal.z * cy);

  vec3 world = uSchoolCenter
    + uSchoolRight * (off.x + rp.x)
    + uSchoolUp * (off.y + rp.y)
    + uSchoolForward * (off.z + rp.z);

  vWorld = world;
  vNormalW = normalize(
    uSchoolRight * rn.x +
    uSchoolUp * rn.y +
    uSchoolForward * rn.z
  );
  vTint = aTint;
  vLocal = p;
  vTail = tail;
  vPhase = aPhase;

  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
`,fishFrag:`precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vTint;
varying vec3 vLocal;
varying float vTail;
varying float vPhase;

void main() {
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  // countershading: dark blue-green back, bright silver belly
  vec3 back = mix(vec3(0.035, 0.075, 0.095), vTint * 0.42, 0.55);
  vec3 belly = vec3(0.62, 0.68, 0.70) * (0.75 + 0.35 * vTint.g);
  float upness = smoothstep(-0.55, 0.55, N.y);
  vec3 albedo = mix(belly, back, upness);
  albedo *= 0.86 + 0.22 * vnoise(vec2(vLocal.z * 34.0, vLocal.x * 20.0 + vPhase));

  // thin-film flash on the flanks, strongest when looking along the body
  float flank = smoothstep(0.25, 0.95, 1.0 - abs(N.y));
  vec3 sheen = lifeThinFilm(N, V, vTint, 0.42 * flank);
  albedo += sheen * vec3(0.45, 0.65, 0.75);

  // eye: tiny dark disc with a wet catchlight
  vec2 ep = vec2(abs(vLocal.x), vLocal.y) - vec2(0.052, 0.026);
  float eye = smoothstep(0.024, 0.012, length(ep)) * smoothstep(0.20, 0.30, vLocal.z);
  albedo = mix(albedo, vec3(0.006, 0.008, 0.009), eye);
  float glint = smoothstep(0.010, 0.002, length(ep - vec2(-0.006, 0.008))) * eye;
  albedo += vec3(0.55, 0.7, 0.75) * glint;

  // faint gill line
  float gill = smoothstep(0.020, 0.0, abs(vLocal.z - 0.23)) * 0.3;
  albedo *= 1.0 - gill;

  float sunV = lifeSunVis(depth);
  vec3 ambient = lifeAmbient(N, depth);
  float wrap = max((dot(N, uSunDir) + 0.4) / 1.4, 0.0);
  vec3 col = albedo * (ambient * 1.15 + uSunColor * sunV * wrap * 0.62);

  // metallic glint from the surface light
  vec3 H = normalize(V + uSunDir);
  float spec = pow(max(dot(N, H), 0.0), 60.0);
  col += uSunColor * spec * sunV * 0.55 * flank;

  // fresnel rim reads a school at 50 m as a single silver body
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += uScatter * fres * 0.45;
  col += lifeThinFilm(N, V, vTint, 0.18) * fres * 0.4;

  vec3 lampSpec;
  float lamp = lifeSubLamp(vWorld, N, lampSpec);
  col += albedo * lamp * vec3(1.0, 0.9, 0.72) * 1.5;
  col += lampSpec * 0.55;

  col += albedo * lifeCaustic(vWorld, N, depth, 0.28);

  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}
`,benthicVert:`precision highp float;

uniform float uTime;
uniform float uSway;

attribute float aPhase;
attribute vec3 aTint;
attribute vec3 aCol;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vCol;
varying vec3 vTint;
varying vec3 vLocal;
varying vec2 vUv;

void main() {
  vec3 p = position;
  float h = clamp(uv.y, 0.0, 1.0);

  if (uSway > 0.0001) {
    float ph = aPhase + length(instanceMatrix[3].xyz) * 0.11;
    p.x += sin(uTime * 0.95 + ph + h * 4.2) * uSway * h * h;
    p.z += cos(uTime * 0.74 + ph * 1.3 + h * 3.6) * uSway * h * h * 0.8;
  }

  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vCol = aCol;
  vTint = aTint;
  vLocal = position;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,benthicFrag:`precision highp float;

uniform float uCausticStrength;
uniform float uTrans;
uniform float uRough;
// 0 = painted vertex colour is the albedo (rocks, grass).
// 1 = painted colour is hue detail only, so vCol * aTint does not square the
//     darkness of a coral that is already a dark pigment.
uniform float uPigment;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vCol;
varying vec3 vTint;
varying vec3 vLocal;
varying vec2 vUv;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  vec3 pigment = vCol / max(max(vCol.r, vCol.g), max(vCol.b, 0.001));
  vec3 baseCol = mix(vCol, pigment, clamp(uPigment, 0.0, 1.0));
  vec3 albedo = baseCol * vTint;
  // cavity + polyp mottling from world position (no UV seams)
  float cavity = vnoise(vWorld.xz * 11.0 + vWorld.y * 7.0);
  float macro = vnoise(vWorld.xz * 0.9 + 17.0);
  albedo *= 0.72 + 0.45 * cavity;
  albedo *= 0.78 + 0.36 * macro;
  albedo = mix(albedo, albedo * vec3(0.65, 0.85, 0.9), pow(max(N.y, 0.0), 3.0) * 0.22);

  float sunV = lifeSunVis(depth);
  float wrap = max((dot(N, uSunDir) + 0.35) / 1.35, 0.0);
  vec3 ambient = lifeAmbient(N, depth);
  vec3 col = albedo * (ambient * 1.25 + uSunColor * sunV * wrap * 0.75);

  col += albedo * lifeCaustic(vWorld, N, depth, uCausticStrength);

  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.35;
  col += spec * uSunColor * (0.22 + 0.25 * uRough);

  // thin flesh / tentacle glow when backlit
  float trans = pow(max(dot(-V, uSunDir), 0.0), 2.2) * sunV;
  col += albedo * vec3(0.95, 0.62, 0.45) * trans * uTrans;

  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += uScatter * fres * 0.18;

  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}
`,jellyBellVert:`precision highp float;

uniform float uTime;

attribute vec3 aBase;
attribute float aPhase;
attribute float aJScale;
attribute float aHue;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vRim;
varying float vHue;

void main() {
  float pulse = sin(uTime * 1.55 + aPhase);
  vec3 p = position;
  p.xz *= 1.0 + 0.17 * pulse;
  p.y *= 1.0 - 0.11 * pulse;

  vec3 base = aBase;
  base.x += sin(uTime * 0.19 + aPhase) * 0.55;
  base.y += sin(uTime * 0.12 + aPhase * 1.7) * 0.32;
  base.z += cos(uTime * 0.16 + aPhase * 0.9) * 0.48;

  float tilt = sin(uTime * 0.33 + aPhase) * 0.12;
  float ct = cos(tilt);
  float st = sin(tilt);
  vec3 rp = vec3(p.x * ct - p.y * st, p.x * st + p.y * ct, p.z);
  rp.x += p.z * sin(tilt * 0.7) * 0.4;

  vec3 rn = vec3(normal.x * ct - normal.y * st, normal.x * st + normal.y * ct, normal.z);
  vec3 world = base + rp * aJScale;
  vWorld = world;
  vNormalW = normalize(rn);
  vLocal = rp;
  vRim = smoothstep(0.02, 0.16, length(rp.xz));
  vHue = aHue;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
`,jellyBellFrag:`precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vRim;
varying float vHue;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);
  float ndv = max(dot(N, V), 0.0);

  vec3 flesh = mix(vec3(0.52, 0.58, 0.62), vec3(0.72, 0.60, 0.62), vHue);
  vec3 col = flesh * (lifeAmbient(N, depth) * 1.6 + uSunColor * lifeSunVis(depth) * 0.2);
  col += flesh * pow(1.0 - ndv, 2.5) * 0.55;
  col += vec3(0.18, 0.26, 0.28) * vRim * 0.4;

  // four radial canals and a faint gut
  float a = atan(vLocal.z, vLocal.x);
  float canals = pow(abs(cos(a * 2.0)), 24.0) * vRim;
  col += vec3(0.30, 0.34, 0.32) * canals * 0.4;
  float gut = smoothstep(0.05, 0.0, length(vLocal.xz)) * 0.5;
  col += vec3(0.42, 0.32, 0.26) * gut;

  vec3 lampSpec;
  float lamp = lifeSubLamp(vWorld, N, lampSpec);
  col += flesh * lamp * 1.5;

  float alpha = 0.18 + 0.46 * pow(1.0 - ndv, 1.6) + 0.12 * vRim;
  alpha = clamp(alpha, 0.0, 0.78);

  gl_FragColor = vec4(finishLife(col, vWorld), alpha);
}
`,jellyTentacleVert:`precision highp float;

uniform float uTime;

attribute vec3 aBase;
attribute float aPhase;
attribute float aJScale;
attribute float aHue;

varying vec3 vWorld;
varying float vT;
varying float vHue;

void main() {
  float t = clamp(uv.y, 0.0, 1.0);
  vT = t;

  vec3 p = position;
  // trailing wave: tip lags the bell, amplitude grows toward the tip
  float wave = sin(uTime * 1.35 + aPhase - t * 4.6);
  p.x += wave * (0.10 + t * 0.45) * t;
  p.z += cos(uTime * 1.06 + aPhase * 1.31 - t * 3.9) * (0.08 + t * 0.34) * t;
  p.xz *= 1.0 + sin(uTime * 1.55 + aPhase) * 0.06 * (1.0 - t);

  vec3 base = aBase;
  base.x += sin(uTime * 0.19 + aPhase) * 0.55;
  base.y += sin(uTime * 0.12 + aPhase * 1.7) * 0.32;
  base.z += cos(uTime * 0.16 + aPhase * 0.9) * 0.48;

  vec3 world = base + p * aJScale;
  vWorld = world;
  vHue = aHue;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
`,jellyTentacleFrag:`precision highp float;

varying vec3 vWorld;
varying float vT;
varying float vHue;

void main() {
  float depth = max(-vWorld.y, 0.0);
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 flesh = mix(vec3(0.58, 0.64, 0.66), vec3(0.70, 0.55, 0.58), vHue);
  vec3 col = flesh * (lifeAmbient(vec3(0.0, 1.0, 0.0), depth) * 1.2);
  float edge = smoothstep(0.0, 0.16, vT) * smoothstep(1.0, 0.55, vT);
  if (edge < 0.04) discard;
  float alpha = (0.16 + 0.30 * (1.0 - vT)) * edge;
  col += flesh * pow(1.0 - abs(dot(vec3(0.0, 1.0, 0.0), V)), 2.0) * 0.2;
  gl_FragColor = vec4(finishLife(col, vWorld), alpha);
}
`,whaleVert:`precision highp float;

uniform float uTime;

attribute float aPhase;
attribute float aPart;
attribute vec3 aTint;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying vec3 vTint;
varying float vPart;
varying float vTail;

void main() {
  vec3 p = position;
  float tail = clamp((7.2 - p.z) / 14.2, 0.0, 1.0);
  float wave = sin(uTime * 0.62 + aPhase - p.z * 0.30);

  // slow lateral undulation through the peduncle
  p.x += wave * pow(tail, 2.0) * 0.42;
  // vertical fluke stroke, much heavier and slower than a fish
  float stroke = sin(uTime * 0.66 + aPhase - p.z * 0.38 + 0.55);
  p.y += stroke * pow(tail, 3.0) * 0.34;
  if (aPart > 2.5 && aPart < 3.5) {
    p.y += stroke * 0.72;
  }
  // pectoral fins scull with a lag
  if (aPart > 0.5 && aPart < 2.5) {
    float fin = sin(uTime * 0.31 + aPhase + abs(p.x) * 0.11);
    p.y += fin * 0.075 * clamp(abs(p.x) / 3.2, 0.0, 1.0);
    p.z += fin * 0.05;
  }
  // head lifts a touch when the fluke drives
  p.y += stroke * 0.055 * smoothstep(4.0, 7.2, p.z);

  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vLocal = p;
  vTint = aTint;
  vPart = aPart;
  vTail = tail;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,whaleFrag:`precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying vec3 vTint;
varying float vPart;
varying float vTail;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  // countershading: slate dorsal, bone-white ventral, mottled boundary
  float mottle = vnoise(vec2(vLocal.z * 1.7 + vLocal.x * 0.9, vLocal.y * 3.4)) * 0.5
              + vnoise(vec2(vLocal.z * 6.0, vLocal.x * 2.2 + 9.0)) * 0.5;
  float bellyLine = -0.08 + mottle * 0.16;
  float down = smoothstep(0.18, -0.42, N.y) * smoothstep(bellyLine - 0.1, bellyLine + 0.28, vLocal.y);
  vec3 dorsal = vec3(0.055, 0.075, 0.085) * vTint;
  vec3 ventral = vec3(0.62, 0.63, 0.585) * (0.72 + 0.38 * vTint.g);
  vec3 albedo = mix(dorsal, ventral, down);

  // throat pleats on the ventral surface
  float throat = smoothstep(2.0, 5.4, vLocal.z) * down;
  float pleat = smoothstep(0.68, 0.98, sin(vLocal.x * 46.0 + vLocal.z * 4.0) * 0.5 + 0.5);
  albedo *= 1.0 - throat * pleat * 0.28;

  // barnacles: pale clusters high on the head and trailing edge
  float barnacleMask = smoothstep(1.2, 3.0, vLocal.z) * 0.55
                     + smoothstep(0.2, 1.0, vTail) * 0.65
                     + smoothstep(0.5, 0.95, N.y) * 0.3;
  float barn = smoothstep(0.80, 0.90, vnoise(vec2(vLocal.z * 11.0, vLocal.x * 13.0 + vLocal.y * 3.0)));
  barn *= clamp(barnacleMask, 0.0, 1.0);
  albedo = mix(albedo, vec3(0.52, 0.52, 0.46), barn * 0.7);

  // old white scars, thin and irregular
  float scar = smoothstep(0.90, 0.98, vnoise(vec2(vLocal.z * 2.6, vLocal.x * 0.8 + 21.0)));
  albedo = mix(albedo, vec3(0.55, 0.56, 0.52), scar * 0.35);

  // pectoral fin leading edge is lighter and knobbly
  if (vPart > 0.5 && vPart < 2.5) {
    float edge = smoothstep(2.4, 3.4, abs(vLocal.x));
    albedo = mix(albedo, vec3(0.60, 0.60, 0.56), edge * 0.45);
    albedo += vec3(0.10) * step(0.76, vnoise(vec2(vLocal.z * 16.0, vLocal.x * 16.0))) * edge;
  }

  float sunV = lifeSunVis(depth);
  vec3 ambient = lifeAmbient(N, depth);
  float wrap = max((dot(N, uSunDir) + 0.3) / 1.3, 0.0);
  vec3 col = albedo * (ambient * 1.4 + uSunColor * sunV * wrap * 0.8);

  // wet hide: broad, soft specular rather than sharp plastic
  vec3 H = normalize(V + uSunDir);
  float sheen = pow(max(dot(N, H), 0.0), 26.0) * 0.28;
  col += uSunColor * sheen * sunV;

  vec3 lampSpec;
  float lamp = lifeSubLamp(vWorld, N, lampSpec);
  col += albedo * lamp * vec3(1.0, 0.9, 0.74) * 1.9;

  // bioluminescent motes drifting past catch the skin
  float mote = step(0.996, vnoise(vec2(vLocal.z * 3.1, vLocal.x * 2.7 + uTime * 0.2)));
  col += vec3(0.15, 0.45, 0.34) * mote * 0.25;

  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.2);
  col += uScatter * fres * 0.22;

  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}
`,snowVert:`precision highp float;

uniform float uTime;
uniform vec3 uCenter;
uniform vec3 uBox;
uniform float uFall;
uniform float uSize;
uniform float uPixelScale;
uniform float uBrightness;
uniform float uDensity;

attribute vec2 aSeed;
attribute float aSize;
attribute float aSpeed;

varying vec3 vWorld;
varying float vAlpha;
varying float vSeed;

void main() {
  vec3 p = position;
  p.y -= uTime * uFall * (0.35 + aSpeed);
  p.x += sin(uTime * 0.083 + aSeed.x * 6.283) * 0.70
       + sin(uTime * 0.021 + p.y * 0.13 + aSeed.y * 3.1) * 1.15;
  p.z += cos(uTime * 0.061 + aSeed.y * 6.283) * 0.62;

  vec3 box = uBox * 2.0;
  vec3 rel = mod(p - uCenter + uBox, box) - uBox;
  vec3 world = uCenter + rel;
  float dist = length(cameraPosition - world);

  vec4 mv = viewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(aSize * uSize * uPixelScale * (20.0 / max(dist, 0.65)), 1.0, 5.0);

  // no giant foreground blobs, no soup at the far edge
  vAlpha = smoothstep(0.28, 1.3, dist) * (0.55 + 0.45 * uDensity) * uBrightness;
  vAlpha *= 1.0 - smoothstep(uBox.z * 1.5, uBox.z * 2.0, length(rel));
  vWorld = world;
  vSeed = aSeed.x;
}
`,snowFrag:`precision highp float;

uniform vec3 uColor;
uniform float uGlow;

varying vec3 vWorld;
varying float vAlpha;
varying float vSeed;

void main() {
  vec2 q = gl_PointCoord - 0.5;
  float d = length(q);
  float sprite = smoothstep(0.5, 0.06, d);
  if (sprite < 0.01) discard;

  // tiny irregular flake: not every particle is a perfect disc
  float flake = 0.7 + 0.5 * fract(sin(vSeed * 71.7) * 4137.1 + dot(q, q) * 3.0);
  vec3 col = uColor * (0.55 + 0.65 * sprite) * flake;
  col += vec3(0.35, 0.55, 0.55) * pow(sprite, 4.0) * uGlow;

  float fogT = 1.0 - exp(-length(cameraPosition - vWorld) * 0.026);
  vec3 fogged = finishLife(col, vWorld);
  float alpha = sprite * vAlpha * (1.0 - fogT * 0.72);
  gl_FragColor = vec4(fogged, alpha);
}
`,deepPointsVert:`precision highp float;

uniform float uTime;
uniform float uSize;
uniform float uPixelScale;
uniform float uDrift;
uniform float uBlink;

attribute vec2 aSeed;
attribute float aSize;
attribute float aSpeed;
attribute float aPhase;

varying vec3 vWorld;
varying float vAlpha;
varying float vPhase;
varying float vSeed;

void main() {
  vec3 p = position;
  p.x += sin(uTime * 0.11 + aSeed.x * 6.283) * uDrift * (0.4 + aSpeed);
  p.y += sin(uTime * 0.17 + aPhase * 6.283) * uDrift * 0.55;
  p.z += cos(uTime * 0.09 + aSeed.y * 6.283) * uDrift * (0.4 + aSpeed);

  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = length(cameraPosition - p);
  gl_PointSize = clamp(aSize * uSize * uPixelScale * (13.0 / max(dist, 0.8)), 1.0, 12.0);

  float blink = mix(0.55, 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * uBlink + aPhase * 6.283), 4.0), step(0.01, uBlink));
  vAlpha = blink * smoothstep(0.4, 2.0, dist);
  vWorld = p;
  vPhase = aPhase;
  vSeed = aSeed.x;
}
`,deepPointsFrag:`precision highp float;

uniform vec3 uColor;
uniform vec3 uCore;
uniform float uGlow;

varying vec3 vWorld;
varying float vAlpha;
varying float vPhase;
varying float vSeed;

void main() {
  vec2 q = gl_PointCoord - 0.5;
  float d = length(q);
  float core = smoothstep(0.18, 0.0, d);
  float halo = smoothstep(0.5, 0.1, d) * 0.55;
  if (halo < 0.01) discard;

  // lanternfish photophores sit as pairs; slight vertical elongation
  vec2 qq = vec2(q.x * 1.15, q.y * 1.8);
  float pair = smoothstep(0.16, 0.02, length(qq - vec2(0.0, 0.10)))
             + smoothstep(0.16, 0.02, length(qq + vec2(0.0, 0.10)));

  vec3 col = uColor * (halo + core * uGlow) + uCore * core * (0.5 + 0.5 * pair);
  col *= 0.7 + 0.6 * fract(sin(vSeed * 57.3 + vPhase) * 715.7);
  vec3 fogged = finishLife(col, vWorld);
  float dist = length(cameraPosition - vWorld);
  float alpha = (halo + core) * vAlpha * (1.0 - smoothstep(70.0, 160.0, dist));
  gl_FragColor = vec4(fogged, alpha);
}
`,wakeVert:`precision highp float;

uniform float uTime;
uniform float uPixelScale;
uniform float uLife;
uniform float uSize;

attribute float aBirth;
attribute vec3 aVel;
attribute float aSeed;
attribute float aSize;

varying vec3 vWorld;
varying float vAlpha;
varying float vSeed;

void main() {
  float age = uTime - aBirth;
  float alive = step(0.0, age) * step(age, uLife);

  vec3 p = position + aVel * age;
  p.x += sin(age * 1.15 + aSeed * 6.283) * 0.16 * age;
  p.y += age * 0.11 + sin(age * 0.9 + aSeed * 2.1) * 0.10 * age;
  p.z += cos(age * 0.83 + aSeed * 4.7) * 0.14 * age;

  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = length(cameraPosition - p);
  gl_PointSize = alive * clamp(aSize * uSize * uPixelScale * (1.0 + age * 0.12) * (16.0 / max(dist, 0.7)), 0.0, 18.0);
  if (alive < 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
  }

  float decay = 1.0 - age / uLife;
  vAlpha = clamp(decay * decay, 0.0, 1.0) * smoothstep(0.4, 1.2, dist);
  vWorld = p;
  vSeed = aSeed;
}
`,wakeFrag:`precision highp float;

varying vec3 vWorld;
varying float vAlpha;
varying float vSeed;

void main() {
  if (vAlpha < 0.002) discard;
  vec2 q = gl_PointCoord - 0.5;
  float d = length(q);
  float core = smoothstep(0.16, 0.0, d);
  float halo = smoothstep(0.5, 0.04, d);
  if (halo < 0.01) discard;

  vec3 bio = vec3(0.24, 0.95, 0.70);
  vec3 col = bio * halo * 1.5 + vec3(0.55, 1.0, 0.85) * core * 2.2;
  // a few sparks burn blue
  col = mix(col, vec3(0.25, 0.55, 1.0), step(0.87, fract(vSeed * 31.7)) * 0.55);
  col *= 0.8 + 0.4 * fract(vSeed * 91.3);

  vec3 fogged = finishLife(col, vWorld);
  float dist = length(cameraPosition - vWorld);
  gl_FragColor = vec4(fogged, halo * vAlpha * (1.0 - smoothstep(45.0, 90.0, dist)));
}
`,turtleVert:`precision highp float;

uniform float uTime;
attribute float aPart;
attribute float aPhase;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;

void main() {
  vec3 p = position;
  float t = uTime;
  float ph = aPhase;

  if (aPart > 0.5 && aPart < 2.5) {
    // front flippers: a slow, powerful downstroke
    float side = aPart < 1.5 ? -1.0 : 1.0;
    float w = clamp(abs(p.x) / 0.95, 0.0, 1.0);
    float flap = sin(t * 0.78 + ph);
    p.y += flap * 0.34 * w;
    p.z += sin(t * 0.78 + ph + 1.35) * 0.16 * w * side;
    p.x += flap * 0.05 * w;
  } else if (aPart > 2.5 && aPart < 4.5) {
    // rear paddles, smaller and lagging
    float side = aPart < 3.5 ? -1.0 : 1.0;
    float w = clamp(abs(p.x) / 0.55, 0.0, 1.0);
    p.y += sin(t * 0.62 + ph - 1.1) * 0.12 * w;
    p.z += sin(t * 0.62 + ph + 0.4) * 0.10 * w * side;
  } else if (aPart > 4.5) {
    // head/neck: looks around slowly
    p.x += sin(t * 0.23 + ph) * 0.035;
    p.z += sin(t * 0.31 + ph * 1.7) * 0.028;
  }

  p.y += sin(t * 0.55 + ph) * 0.018;
  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vLocal = p;
  vPart = aPart;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,turtleFrag:`precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  vec3 shell = vec3(0.16, 0.19, 0.115);
  vec3 skin = vec3(0.36, 0.36, 0.25);
  vec3 belly = vec3(0.62, 0.58, 0.42);
  vec3 albedo = skin;

  if (vPart < 0.5) {
    // keratin scutes: irregular polygons in shell space
    vec2 sp = vLocal.xz * 7.0;
    float plate = smoothstep(0.44, 0.5, abs(fract(sp.x) - 0.5) + abs(fract(sp.y) - 0.5));
    float grain = vnoise(vLocal.xz * 24.0);
    albedo = mix(shell, shell * 1.8 + vec3(0.05, 0.04, 0.01), plate * 0.45);
    albedo *= 0.75 + 0.4 * grain;
    albedo = mix(albedo, vec3(0.30, 0.26, 0.15), smoothstep(0.4, 0.8, vnoise(vLocal.xz * 3.1)) * 0.35);
  } else {
    albedo = mix(skin, belly, smoothstep(0.1, -0.5, N.y) * 0.6);
    albedo *= 0.8 + 0.3 * vnoise(vLocal.xy * 20.0 + vLocal.z * 4.0);
    if (vPart > 4.5) {
      // head: eye and beak
      vec2 ep = vec2(abs(vLocal.x), vLocal.y) - vec2(0.055, 0.02);
      float eye = smoothstep(0.022, 0.010, length(ep)) * smoothstep(0.10, 0.18, vLocal.z);
      albedo = mix(albedo, vec3(0.008), eye);
      albedo = mix(albedo, vec3(0.48, 0.46, 0.36), smoothstep(0.24, 0.30, vLocal.z) * 0.5);
    }
  }

  float sunV = lifeSunVis(depth);
  vec3 ambient = lifeAmbient(N, depth);
  float wrap = max((dot(N, uSunDir) + 0.4) / 1.4, 0.0);
  vec3 col = albedo * (ambient * 1.25 + uSunColor * sunV * wrap * 0.7);
  col += albedo * lifeCaustic(vWorld, N, depth, 0.85);
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.25 + spec * 0.2;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += uScatter * fres * 0.2;
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}
`,mantaVert:`precision highp float;

uniform float uTime;
uniform float uPhase;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;

void main() {
  vec3 p = position;
  float t = uTime;
  float span = clamp(abs(p.x) / 2.6, 0.0, 1.0);
  float flap = sin(t * 0.62 + uPhase);
  // wing flex grows toward the tips, with a lag along the chord
  p.y += flap * 0.42 * pow(span, 1.55) * (0.7 + 0.3 * sin(t * 0.62 + uPhase - p.z * 0.5));
  p.z += flap * 0.07 * span * (p.z * 0.25);
  // cephalic horns steer gently
  if (abs(p.z) > 1.0) {
    p.y += sin(t * 0.44 + uPhase) * 0.025;
  }
  vec4 world = modelMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vLocal = p;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,mantaFrag:`precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  vec3 dorsal = vec3(0.045, 0.060, 0.070);
  vec3 ventral = vec3(0.66, 0.68, 0.66);
  float down = smoothstep(0.15, -0.45, N.y);
  vec3 albedo = mix(dorsal, ventral, down);

  // faint dorsal markings near the shoulders
  float mark = smoothstep(0.62, 0.8, vnoise(vLocal.xz * 3.6 + 6.0));
  albedo += vec3(0.06, 0.07, 0.07) * mark * (1.0 - down) * 0.5;

  // gill slits on the underside, fanned behind the mouth
  if (down > 0.5) {
    float slits = smoothstep(0.012, 0.0, abs(vLocal.z - 0.30)) +
                  smoothstep(0.012, 0.0, abs(vLocal.z - 0.18)) +
                  smoothstep(0.012, 0.0, abs(vLocal.z - 0.06));
    float reach = smoothstep(0.55, 0.1, abs(vLocal.x));
    albedo *= 1.0 - slits * reach * 0.55;
  }

  // mouth line and cephalic fins
  float mouth = smoothstep(0.035, 0.0, abs(vLocal.z - 0.42)) * smoothstep(0.55, 0.1, abs(vLocal.x));
  albedo *= 1.0 - mouth * 0.5;

  float sunV = lifeSunVis(depth);
  vec3 ambient = lifeAmbient(N, depth);
  float wrap = max((dot(N, uSunDir) + 0.4) / 1.4, 0.0);
  vec3 col = albedo * (ambient * 1.3 + uSunColor * sunV * wrap * 0.7);
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.35 + spec * 0.25;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.8);
  col += uScatter * fres * 0.24;
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}
`,sharkVert:`precision highp float;

uniform float uTime;
attribute float aPhase;
attribute vec3 aTint;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying vec3 vTint;

void main() {
  vec3 p = position;
  float tail = clamp(-p.z / 1.0, 0.0, 1.0);
  float swim = sin(uTime * 2.1 + aPhase - p.z * 3.4);
  p.x += swim * 0.10 * pow(tail, 1.8);
  p.y += sin(uTime * 1.3 + aPhase) * 0.008 * tail;
  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vLocal = p;
  vTint = aTint;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,sharkFrag:`precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying vec3 vTint;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  vec3 back = mix(vec3(0.18, 0.16, 0.115), vTint * 0.22, 0.4);
  vec3 belly = vec3(0.64, 0.62, 0.54);
  float down = smoothstep(0.2, -0.42, N.y);
  vec3 albedo = mix(back, belly, down);

  // leopard shark rosettes: dark clusters with a lighter centre
  vec2 sp = vLocal.xz * 11.0;
  float n = vnoise(sp + 3.2);
  float rosette = smoothstep(0.55, 0.66, n) * smoothstep(0.85, 0.70, n + 0.08);
  float spot = smoothstep(0.70, 0.78, vnoise(sp * 2.3 + 7.0));
  albedo = mix(albedo, vec3(0.075, 0.07, 0.055), (rosette * 0.6 + spot * 0.4) * (1.0 - down * 0.5));

  // gill slits and snout
  float gill = smoothstep(0.012, 0.0, abs(vLocal.z + 0.28)) * smoothstep(0.11, 0.02, abs(vLocal.y));
  albedo *= 1.0 - gill * 0.4;
  albedo = mix(albedo, vec3(0.07), smoothstep(0.36, 0.46, vLocal.z) * 0.4);

  float sunV = lifeSunVis(depth);
  vec3 ambient = lifeAmbient(N, depth);
  float wrap = max((dot(N, uSunDir) + 0.4) / 1.4, 0.0);
  vec3 col = albedo * (ambient * 1.25 + uSunColor * sunV * wrap * 0.65);
  col += albedo * lifeCaustic(vWorld, N, depth, 0.55);
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.35 + spec * 0.2;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += uScatter * fres * 0.22;
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}
`,squidVert:`precision highp float;

uniform float uTime;
uniform float uFlash;

attribute float aPart;
attribute float aPhase;
attribute vec3 aTint;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;
varying vec3 vTint;
varying float vPhase;

void main() {
  vec3 p = position;
  float t = uTime;

  if (aPart < 0.5) {
    // mantle: a slow jet pulse
    float pulse = sin(t * 0.9 + aPhase);
    p.xz *= 1.0 + pulse * 0.06;
    p.y += sin(t * 0.45 + aPhase) * 0.01;
  } else if (aPart < 1.5) {
    // eight arms: travelling wave, tips lag
    float u = clamp(-p.z / 0.7, 0.0, 1.0);
    p.x += sin(t * 1.5 + aPhase - u * 4.4) * 0.10 * u * u;
    p.y += cos(t * 1.15 + aPhase * 1.2 - u * 3.2) * 0.055 * u * u;
  } else {
    // tail fins: small sculling flap
    p.x += sin(t * 1.1 + aPhase) * 0.03;
  }

  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vLocal = position;
  vPart = aPart;
  vTint = aTint;
  vPhase = aPhase;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,squidFrag:`precision highp float;

uniform float uFlash;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;
varying vec3 vTint;
varying float vPhase;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  vec3 skin = mix(vec3(0.32, 0.11, 0.075), vTint * 0.55, 0.6);
  vec3 pale = vec3(0.55, 0.46, 0.38);
  float down = smoothstep(0.15, -0.5, N.y);
  vec3 albedo = mix(skin, pale, down * 0.65);

  // chromatophores: a slow colour wave and sudden defensive flashing
  float wave = sin(vLocal.z * 16.0 - uTime * 2.2 + vPhase * 6.0);
  float mottle = smoothstep(0.55, 0.85, vnoise(vLocal.xy * 16.0 + vLocal.z * 9.0));
  albedo = mix(albedo, vec3(0.62, 0.20, 0.13), mottle * (0.4 + 0.3 * wave));
  float flash = uFlash * (0.55 + 0.45 * sin(uTime * 7.0 + vPhase * 12.0));
  albedo += vec3(0.75, 0.72, 0.62) * flash * 0.8;

  // huge eye on each side of the mantle
  vec2 ep = vec2(abs(vLocal.x), vLocal.y) - vec2(0.075, 0.015);
  float eye = smoothstep(0.035, 0.018, length(ep)) * smoothstep(-0.4, -0.15, vLocal.z);
  albedo = mix(albedo, vec3(0.015, 0.012, 0.01), eye);
  float gold = smoothstep(0.042, 0.030, length(ep)) * (1.0 - smoothstep(0.024, 0.016, length(ep)));
  albedo += vec3(0.55, 0.40, 0.14) * gold * 0.8;

  float sunV = lifeSunVis(depth);
  vec3 ambient = lifeAmbient(N, depth);
  float wrap = max((dot(N, uSunDir) + 0.4) / 1.4, 0.0);
  vec3 col = albedo * (ambient * 1.35 + uSunColor * sunV * wrap * 0.5);
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.5 + spec * 0.35;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.8);
  col += uScatter * fres * 0.25;
  col += albedo * lifeThinFilm(N, V, vTint, 0.15);
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}
`,anglerVert:`precision highp float;

uniform float uTime;
attribute float aPart;
attribute float aPhase;
attribute vec3 aTint;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;
varying vec3 vTint;
varying float vPhase;

void main() {
  vec3 p = position;
  float t = uTime;
  float wag = sin(t * 0.9 + aPhase);

  if (aPart < 0.5) {
    float tail = clamp(-(p.z + 0.10) / 0.30, 0.0, 1.0);
    p.x += wag * 0.035 * tail * tail;
  } else if (aPart < 1.5) {
    // illicium bends and the lure dangles
    float h = clamp(p.y / 0.34, 0.0, 1.0);
    p.x += sin(t * 0.55 + aPhase) * 0.055 * h;
    p.z += cos(t * 0.43 + aPhase * 1.4) * 0.035 * h;
  } else {
    p.x += sin(t * 0.7 + aPhase) * 0.008;
    p.y += sin(t * 0.8 + aPhase * 1.7) * 0.006;
  }

  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vLocal = position;
  vPart = aPart;
  vTint = aTint;
  vPhase = aPhase;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,anglerFrag:`precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;
varying vec3 vTint;
varying float vPhase;

void main() {
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  vec3 albedo = vec3(0.075, 0.055, 0.038) * vTint;
  albedo *= 0.7 + 0.55 * vnoise(vLocal.xz * 26.0 + vLocal.y * 12.0);
  albedo = mix(albedo, vec3(0.16, 0.12, 0.08), smoothstep(0.2, -0.4, N.y) * 0.45);

  // jaw line / gape
  float jaw = smoothstep(0.012, 0.0, abs(vLocal.y + 0.025)) * smoothstep(0.10, 0.22, vLocal.z);
  albedo *= 1.0 - jaw * 0.6;

  float sunV = lifeSunVis(depth);
  vec3 col = albedo * (lifeAmbient(N, depth) * 1.2 + uSunColor * sunV * 0.15);
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.5 + spec * 0.12;

  if (vPart > 1.5) {
    // the lure is the only light in the trench
    float pulse = 0.75 + 0.25 * sin(uTime * 1.7 + vPhase * 6.0);
    vec3 lure = vec3(0.32, 1.0, 0.66) * (4.6 * pulse);
    gl_FragColor = vec4(lure, 1.0);
    return;
  }

  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += uScatter * fres * 0.18;
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}
`,dumboVert:`precision highp float;

uniform float uTime;
attribute float aPart;
attribute vec3 aTint;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;
varying vec3 vTint;

void main() {
  vec3 p = position;
  float t = uTime;

  if (aPart < 0.5) {
    // mantle: soft respiratory pulse
    float pulse = sin(t * 0.7);
    p.xz *= 1.0 + pulse * 0.05;
    p.y += sin(t * 0.4) * 0.012;
  } else if (aPart < 1.5) {
    // arms: eight curling ribbons
    float u = clamp(-p.y / 0.22, 0.0, 1.0);
    p.x += sin(t * 1.05 - u * 5.0) * 0.035 * u * u;
    p.z += cos(t * 0.9 - u * 3.7) * 0.03 * u * u;
  } else {
    // dumbo ears: the signature flap
    float side = sign(p.x + 0.0001);
    float w = clamp(abs(p.x) / 0.16, 0.0, 1.0);
    float flap = sin(t * 1.25);
    p.y += flap * 0.05 * w;
    p.z += flap * 0.035 * w * side;
    p.x += side * flap * 0.012 * w;
  }

  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vLocal = position;
  vPart = aPart;
  vTint = aTint;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,dumboFrag:`precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;
varying vec3 vTint;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  vec3 skin = vec3(0.42, 0.16, 0.10) * vTint;
  vec3 pale = vec3(0.66, 0.42, 0.33);
  float down = smoothstep(0.2, -0.5, N.y);
  vec3 albedo = mix(skin, pale, down * 0.55);
  albedo *= 0.78 + 0.38 * vnoise(vLocal.xy * 24.0 + vLocal.z * 8.0);

  // suckers on the arms
  if (vPart > 0.5 && vPart < 1.5) {
    float row = smoothstep(0.06, 0.0, abs(fract(vLocal.y * 26.0) - 0.5));
    albedo += vec3(0.22, 0.14, 0.11) * row * down * 0.5;
  }

  float sunV = lifeSunVis(depth);
  vec3 col = albedo * (lifeAmbient(N, depth) * 1.3 + uSunColor * sunV * 0.2);
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.4 + spec * 0.2;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += uScatter * fres * 0.22;
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}
`,crabVert:`precision highp float;

uniform float uTime;
attribute float aPart;
attribute float aPhase;
attribute vec3 aTint;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;
varying vec3 vTint;

void main() {
  vec3 p = position;
  float t = uTime;
  float ph = aPhase;

  if (aPart > 0.5 && aPart < 1.5) {
    // legs: alternating scuttle
    float side = sign(p.x + 0.0001);
    p.y += sin(t * 5.0 + ph + p.z * 18.0 + side) * 0.006;
    p.z += sin(t * 5.0 + ph + p.z * 18.0) * 0.006;
  } else if (aPart > 1.5) {
    // claws: slow feeding motion
    p.y += sin(t * 1.2 + ph + 1.7) * 0.008;
    p.z += cos(t * 0.9 + ph) * 0.006;
  }
  p.y += sin(t * 2.1 + ph) * 0.003;

  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vLocal = position;
  vPart = aPart;
  vTint = aTint;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,crabFrag:`precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;
varying vec3 vTint;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  vec3 albedo = mix(vec3(0.36, 0.12, 0.07), vec3(0.55, 0.28, 0.14), vTint.r);
  albedo *= 0.72 + 0.5 * vnoise(vLocal.xz * 42.0 + vLocal.y * 31.0);
  // pale underside / joints
  albedo = mix(albedo, vec3(0.55, 0.42, 0.30), smoothstep(0.2, -0.4, N.y) * 0.35);
  if (vPart > 0.5) {
    albedo *= 0.82;
    albedo = mix(albedo, vec3(0.62, 0.36, 0.18), smoothstep(0.6, 0.9, vnoise(vLocal.xy * 60.0)));
  }

  float sunV = lifeSunVis(depth);
  vec3 col = albedo * (lifeAmbient(N, depth) * 1.15 + uSunColor * sunV * 0.1);
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.5 + spec * 0.3;
  col += albedo * lifeCaustic(vWorld, N, depth, 0.18);
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}
`,plumeVert:`precision highp float;

uniform float uTime;
uniform vec3 uSubPos;

attribute float aPhase;
attribute vec3 aTint;
attribute vec3 aCol;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vCol;
varying vec3 vTint;
varying vec3 vLocal;
varying vec2 vUv;

void main() {
  vec3 p = position;
  float h = clamp(uv.y, 0.0, 1.0);
  vec3 base = instanceMatrix[3].xyz;

  // Riftia plumes retract in a wave when the boat's lights come close.
  float d = distance(base, uSubPos);
  float retract = smoothstep(14.0, 3.0, d);
  p.y *= 1.0 - 0.72 * retract;
  p.xz *= 1.0 + retract * 0.22;

  float ph = aPhase + base.x * 0.17 + base.z * 0.11;
  float sway = sin(uTime * 0.8 + ph + h * 3.0) * 0.08;
  p.x += sway * h * h;
  p.z += cos(uTime * 0.63 + ph * 1.4) * 0.06 * h * h;

  vec2 away = normalize(base.xz - uSubPos.xz + vec2(0.001, 0.0));
  p.xz += away * retract * 0.22 * h;

  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vCol = aCol;
  vTint = aTint;
  vLocal = position;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`},Ur=26;function Wr(e,t,n,r,i){let a=yr(i),o=new E(Math.cos(t),0,Math.sin(t)),s=new E(-o.z*.32,1,o.x*.32).normalize(),c=[],l=[];for(let t=0;t<15;t++){let u=t/14,d=Math.sin(u*1.02)*n*.72,f=Math.sin(u*1.35)*n*.33-u*u*n*.42,p=Math.sin(u*9.5+i*1.7)*r*.55*u,m=e.clone().addScaledVector(o,d).addScaledVector(s,p);m.y+=f,m.x+=Math.sin(u*5+i)*.16*u,m.z+=Math.cos(u*4.2+i)*.13*u,c.push(m);let h=Math.sin(Math.PI*T.clamp(.14+u*.8,0,1))**.45;l.push(r*h*(.82+a.next()*.34))}return Pr({points:c,widths:l,side:s,twist:i,twistAngle:.55+i%5*.11,color:e=>new N(`#1f2810`).lerp(new N(`#55481f`),e**.75)})}function Gr(){let e=[],t=[],n=[];for(let e=0;e<=11;e++){let r=e/11;t.push(new E(Math.sin(r*2.4)*.32,r*Ur,Math.cos(r*1.9)*.26)),n.push(.085*(1-r)+.016)}e.push({geo:Fr({points:t,radii:n,radial:4,color:e=>new N(`#35401a`).lerp(new N(`#5d5a28`),e)})});for(let t=0;t<26;t++){let n=(.2+t/25*.78)*Ur,r=Math.sin(n/Ur*2.4)*.32,i=Math.cos(n/Ur*1.9)*.26,a=new E(r,n,i),o=t*2.399963%(Math.PI*2)+t%3*.1,s=3.4+t/25*4,c=.22+t/25*.16;e.push({geo:Wr(a,o,s,c,t*17+3)});let l=new Je(.105,0);l.scale(1,.82,1.35),l.translate(a.x+Math.cos(o)*.1,a.y+.1,a.z+Math.sin(o)*.1),wr(l,new N(`#7a742f`)),e.push({geo:l})}return U(e)}function Kr(){let e=[],t=[],r=[];for(let e=0;e<=8;e++){let n=e/8;t.push(new E(Math.sin(n*2.1)*.24,n*12.5,Math.cos(n*1.6)*.18)),r.push(.08*(1-n*.7))}e.push({geo:Fr({points:t,radii:r,radial:4,color:()=>new N(`#4c4a1f`)})});let i=new n(.24,7,5);i.scale(1.15,.9,1.25),i.translate(t[t.length-1].x,12.6,t[t.length-1].z),wr(i,new N(`#7d6b2d`)),e.push({geo:i});let a=new E(t[t.length-1].x,12.72,t[t.length-1].z);for(let t=0;t<20;t++){let n=t/20*Math.PI*2+.2,r=2.2+t%4*.32,i=new E(Math.cos(n),0,Math.sin(n)),o=new E(-i.z*.3,1,i.x*.3).normalize(),s=[],c=[];for(let e=0;e<7;e++){let n=e/6;s.push(new E(a.x+i.x*n*r*.9+Math.sin(n*4+t)*.06,a.y+n*r*.42-n*n*r*.2,a.z+i.z*n*r*.9)),c.push(.16*Math.sin(Math.PI*(.1+n*.85))*(1-n*.45))}e.push({geo:Pr({points:s,widths:c,side:o,twistAngle:.5+t%4*.12,color:e=>new N(`#2c3214`).lerp(new N(`#645a26`),e)})})}return U(e)}function qr(){let e=[];for(let t=0;t<4;t++){let n=t/4*Math.PI*2+.35,r=new E(Math.cos(n),0,Math.sin(n)),i=new E(-r.z,0,r.x),a=[],o=[],s=.72+t%2*.18;for(let e=0;e<4;e++){let n=e/3;a.push(new E(r.x*n*.16+Math.sin(n*2.3+t)*.035,n*s,r.z*n*.16+Math.cos(n*2.1+t)*.03)),o.push(.034*(1-n*.8))}e.push({geo:Pr({points:a,widths:o,side:i,color:e=>new N(`#243b16`).lerp(new N(`#657b34`),e)})})}return U(e)}var Jr=class{group=new k;shared;getHeight;rng;giant=null;bull=null;grass=null;rocks=null;materials=[];geometries=[];giantCount=0;bullCount=0;grassCount=0;cullDist=220;grassCullDist=90;anchor=new E(I.kelp.x,-I.kelp.depth,I.kelp.z);reefAnchor=new E(I.reef.x,-I.reef.depth,I.reef.z);constructor(e,t){this.shared=e,this.getHeight=t,this.rng=yr(99240983),this.group.name=`KelpCathedral`,this.group.visible=!1}init(){let e=this.placeGiantKelp();this.giantCount=e.length,this.giant=this.buildGiant(e),this.bull=this.buildBull(),this.grass=this.buildGrass(),this.rocks=this.buildRocks(e),this.group.add(this.giant,this.bull,this.grass,this.rocks),this.group.visible=!0,this.anchor.y=this.getHeight(this.anchor.x,this.anchor.z)+24}placeGiantKelp(){let e=yr(18852302),t=[],n=I.kelp.x,r=I.kelp.z,i=[];for(let t=0;t<6;t++){let a=t/6*Math.PI*2+.3,o=34+t%3*24;i.push({x:n+Math.cos(a)*o+e.range(-8,8),z:r+Math.sin(a)*o+e.range(-8,8),r:14+t%2*7})}let a=(e,t)=>Math.hypot(e-Ft.x,t-Ft.z),o=o=>{for(let s=0;s<4e3&&t.length<220;s++){let s=i[e.int(0,i.length)],c=e.next()*Math.PI*2,l=Math.sqrt(e.next())*s.r+1,u=s.x+Math.cos(c)*l,d=s.z+Math.sin(c)*l;if(Math.hypot(u-n,d-r)>130||a(u,d)<13||Math.hypot(u-n,d-r)<11)continue;let f=this.getHeight(u,d);if(o&&(f>-9||f<-58)||f>-3)continue;let p=e.range(20,29.5);t.push({x:u,y:f,z:d,yaw:e.next()*Math.PI*2,scale:e.range(.82,1.18),height:p,phase:e.next()*Math.PI*2,tint:new N(e.range(.78,1.08),e.range(.86,1.14),e.range(.72,1.02))})}};return o(!0),t.length<220&&o(!1),t}buildGiant(t){let n=H(this.shared,{vertexShader:W.kelpVert,fragmentBody:W.kelpFrag,side:2,depthWrite:!0}),r=Gr(),i=new Float32Array(t.length),a=new Float32Array(t.length),o=new Float32Array(t.length*3);t.forEach((e,t)=>{i[t]=e.phase,a[t]=Ur,o[t*3]=e.tint.r,o[t*3+1]=e.tint.g,o[t*3+2]=e.tint.b}),r.setAttribute(`aPhase`,new w(i,1)),r.setAttribute(`aHeight`,new w(a,1)),r.setAttribute(`aTint`,new w(o,3));let s=zr(r,n,t.length,`GiantKelp`);return t.forEach((t,n)=>{Br(s,n,t.x,t.y,t.z,t.yaw,t.scale);let r=new e;s.getMatrixAt(n,r);let i=t.height/Ur*t.scale;r.scale(new E(1,i,1)),s.setMatrixAt(n,r)}),Vr(s),this.materials.push(n),this.geometries.push(r),s}buildBull(){let e=yr(0xb011ca1),t=H(this.shared,{vertexShader:W.kelpVert,fragmentBody:W.kelpFrag,side:2,depthWrite:!0}),n=Kr(),r=new Float32Array(140),i=new Float32Array(140),a=new Float32Array(420),o=[],s=I.kelp.x,c=I.kelp.z;for(let t=0;t<140;t++){let n=!1;for(let t=0;t<40&&!n;t++){let t=e.next()*Math.PI*2,r=45+Math.sqrt(e.next())*88,i=s+Math.cos(t)*r,a=c+Math.sin(t)*r;if(Math.hypot(i-Ft.x,a-Ft.z)<16)continue;let l=this.getHeight(i,a);l>-2||(o.push({x:i,y:l,z:a,yaw:e.next()*Math.PI*2,s:e.range(.8,1.22)}),n=!0)}if(!n){let t=s+e.range(-70,70),n=c+e.range(-70,70);o.push({x:t,y:this.getHeight(t,n),z:n,yaw:0,s:1})}r[t]=e.next()*Math.PI*2,i[t]=12.8,a[t*3]=e.range(.8,1.1),a[t*3+1]=e.range(.86,1.16),a[t*3+2]=e.range(.7,1.04)}n.setAttribute(`aPhase`,new w(r,1)),n.setAttribute(`aHeight`,new w(i,1)),n.setAttribute(`aTint`,new w(a,3));let l=zr(n,t,140,`BullKelp`);return o.forEach((e,t)=>Br(l,t,e.x,e.y,e.z,e.yaw,e.s)),Vr(l),this.materials.push(t),this.geometries.push(n),this.bullCount=140,l}buildGrass(){let e=yr(453205),t=H(this.shared,{vertexShader:W.grassVert,fragmentBody:W.grassFrag,side:2,depthWrite:!0}),n=qr(),r=4e3,i=new Float32Array(r),a=new Float32Array(r),o=new Float32Array(r*3),s=zr(n,t,r,`Eelgrass`),c=[this.anchor,this.reefAnchor];for(let t=0;t<r;t++){let n=c[+(t%3==0)],r=0,l=0,u=0;for(let t=0;t<30;t++){let t=e.next()*Math.PI*2,i=Math.sqrt(e.next())*118;if(r=n.x+Math.cos(t)*i,l=n.z+Math.sin(t)*i,u=this.getHeight(r,l),Math.hypot(r-Ft.x,l-Ft.z)>12&&u<-2)break}i[t]=e.next()*Math.PI*2;let d=e.range(.45,1.05);a[t]=d,o[t*3]=e.range(.75,1.08),o[t*3+1]=e.range(.82,1.12),o[t*3+2]=e.range(.7,1),Br(s,t,r,u,l,e.next()*Math.PI*2,d/.8)}return n.setAttribute(`aPhase`,new w(i,1)),n.setAttribute(`aHeight`,new w(a,1)),n.setAttribute(`aTint`,new w(o,3)),Vr(s),this.materials.push(t),this.geometries.push(n),this.grassCount=r,s}buildRocks(e){let t=H(this.shared,{vertexShader:W.benthicVert,fragmentBody:W.benthicFrag,side:0,uniforms:{uSway:{value:0},uCausticStrength:{value:.8},uTrans:{value:0},uRough:{value:.8}}}),n=Rr(0xdeadf00d,1);wr(n,(e,t,n)=>{let r=.5+.5*Math.sin(e*8.3+t*4.1+n*6.7);return new N(`#22251c`).lerp(new N(`#4b4b39`),r*.7)});let r=U([{geo:n,keepSource:!1}]),i=Math.min(72,e.length),a=new Float32Array(i),o=new Float32Array(i*3),s=zr(r,t,i,`HoldfastRocks`),c=yr(16581);return a.forEach((t,n)=>{let r=e[n*17%e.length],i=c.range(.55,1.3);Br(s,n,r.x+c.range(-.8,.8),r.y-.1,r.z+c.range(-.8,.8),c.next()*6.28,i),o[n*3]=c.range(.75,1.05),o[n*3+1]=c.range(.78,1.08),o[n*3+2]=c.range(.7,1)}),r.setAttribute(`aPhase`,new w(a,1)),r.setAttribute(`aTint`,new w(o,3)),Vr(s),this.materials.push(t),this.geometries.push(r),s}update(e,t){this.cullDist=Math.min(220,Math.max(110,t.lifeDistance*1.6)),this.grassCullDist=Math.min(120,t.lifeDistance*.8);let n=Math.hypot(e.position.x-I.kelp.x,e.position.z-I.kelp.z),r=Math.hypot(e.position.x-I.reef.x,e.position.z-I.reef.z);this.group.visible=n<this.cullDist||r<this.grassCullDist,this.grass&&(this.grass.visible=n<this.grassCullDist||r<this.grassCullDist),this.bull&&(this.bull.visible=n<this.cullDist),this.giant&&(this.giant.visible=n<this.cullDist),this.rocks&&(this.rocks.visible=n<this.cullDist)}setQuality(e){let t=e.tier===`battery`?150:e.tier===`balanced`?185:220;if(this.giant&&(this.giant.count=Math.min(this.giantCount,t)),this.bull&&(this.bull.count=Math.min(this.bullCount,e.tier===`battery`?80:e.tier===`balanced`?110:140)),this.grass){let t=e.tier===`battery`?1400:e.tier===`balanced`?2400:4e3;this.grass.count=Math.min(this.grassCount,t)}this.rocks&&(this.rocks.count=e.tier===`battery`?36:e.tier===`balanced`?54:72)}dispose(){for(let e of this.geometries)e.dispose();for(let e of this.materials)e.dispose();this.geometries.length=0,this.materials.length=0,this.group.clear()}};function Yr(e){return e===`sardine`?{sections:[{z:.5,rx:.008,ry:.012},{z:.4,rx:.035,ry:.06},{z:.22,rx:.048,ry:.085},{z:0,rx:.038,ry:.068},{z:-.24,rx:.018,ry:.038},{z:-.42,rx:.008,ry:.018}],tail:[[-.37,0],[-.58,.14],[-.51,0],[-.58,-.14]],dorsal:[[.14,.07],[-.04,.13],[-.14,.06]],pectoral:0,color:new N(.55,.6,.62)}:e===`yellowtail`?{sections:[{z:.5,rx:.012,ry:.02},{z:.38,rx:.06,ry:.12},{z:.16,rx:.08,ry:.165},{z:-.1,rx:.062,ry:.14},{z:-.32,rx:.024,ry:.058},{z:-.44,rx:.01,ry:.024}],tail:[[-.4,0],[-.62,.17],[-.53,0],[-.62,-.17]],dorsal:[[.16,.1],[-.02,.2],[-.18,.08]],pectoral:.2,color:new N(.46,.54,.46)}:{sections:[{z:.46,rx:.01,ry:.018},{z:.34,rx:.045,ry:.1},{z:.12,rx:.058,ry:.14},{z:-.1,rx:.046,ry:.115},{z:-.28,rx:.018,ry:.05},{z:-.4,rx:.007,ry:.02}],tail:[[-.36,0],[-.54,.14],[-.46,0],[-.54,-.14]],dorsal:[[.12,.09],[-.05,.18],[-.16,.07]],pectoral:.18,color:new N(.34,.46,.42)}}function Xr(e){let t=Yr(e),n=[],r=Ir({sections:t.sections,radial:4,capStart:!0,capEnd:!0,color:(e,t,n,r)=>{let i=T.smoothstep(r,-.02,.09);return new N(.36,.42,.46).lerp(new N(.06,.1,.12),i*.8)}});n.push({geo:r});let i=Lr({outline:t.tail,thickness:.012,normalAxis:`x`,color:new N(.26,.32,.34)});n.push({geo:i});let a=Lr({outline:t.dorsal,thickness:.01,normalAxis:`x`,color:new N(.15,.2,.22)});if(n.push({geo:a}),t.pectoral>0){let e=t.pectoral;for(let t of[-1,1]){let r=Lr({outline:[[t*.04,.1],[t*e,.02],[t*.05,-.04]],thickness:.008,normalAxis:`y`,color:new N(.3,.36,.37)});n.push({geo:r})}}let o=U(n);return o.computeBoundingSphere(),o}function Zr(e,t,n,r,i,a){let o=new Float32Array(t*3),s=new Float32Array(t),c=new Float32Array(t),l=new Float32Array(t),u=new Float32Array(t),d=new Float32Array(t*3);for(let e=0;e<t;e++){let t=n.next()*Math.PI*2,f=n.range(-1,1),p=n.next()**.62,m=Math.sqrt(Math.max(0,1-f*f));o[e*3]=Math.cos(t)*m*p*r.x,o[e*3+1]=f*p*r.y,o[e*3+2]=Math.sin(t)*m*p*r.z,s[e]=n.next()*Math.PI*2,c[e]=n.range(8.5,14.5);let h=n.range(i[0],i[1]);l[e]=h,u[e]=n.range(-.28,.28);let g=n.range(.82,1.14);d[e*3]=a.r*g,d[e*3+1]=a.g*n.range(.9,1.1),d[e*3+2]=a.b*n.range(.9,1.12)}e.setAttribute(`aOffset`,new w(o,3)),e.setAttribute(`aPhase`,new w(s,1)),e.setAttribute(`aSpeed`,new w(c,1)),e.setAttribute(`aFishScale`,new w(l,1)),e.setAttribute(`aYaw`,new w(u,1)),e.setAttribute(`aTint`,new w(d,3))}var Qr=[{name:`CathedralColumn`,ax:I.kelp.x-6,ay:-13,az:I.kelp.z+2,rx:13,ry:2.4,rz:10,speed:.062,phase:.4,count:420,size:[.15,.2],ellipsoid:{x:4.6,y:1.55,z:6.8},tint:`#9fb6b0`},{name:`CathedralOuter`,ax:I.kelp.x+26,ay:-19,az:I.kelp.z-30,rx:20,ry:3.2,rz:15,speed:.047,phase:2.1,count:320,size:[.16,.21],ellipsoid:{x:4.2,y:1.7,z:6},tint:`#91aca8`},{name:`ReefSweep`,ax:I.reef.x-24,ay:-33,az:I.reef.z+18,rx:26,ry:3,rz:18,speed:.055,phase:4,count:380,size:[.16,.22],ellipsoid:{x:5.2,y:1.8,z:7.4},tint:`#a6b8b2`},{name:`ShelfEdge`,ax:-70,ay:-92,az:250,rx:30,ry:4.5,rz:25,speed:.039,phase:1.2,count:360,size:[.17,.23],ellipsoid:{x:5.6,y:1.9,z:7.8},tint:`#8fa7a6`},{name:`WestBank`,ax:I.kelp.x-80,ay:-41,az:I.kelp.z-55,rx:22,ry:3.6,rz:18,speed:.051,phase:5.1,count:320,size:[.15,.2],ellipsoid:{x:4.8,y:1.6,z:6.4},tint:`#a3b5b0`}],$r=class{group=new k;shared;getHeight;rng;schools=[];geometries=[];materials=[];cullDist=90;upAxis=new E(0,1,0);tmpTangent=new E;constructor(e,t){this.shared=e,this.getHeight=t,this.rng=yr(94556590),this.group.name=`SardineSchools`,this.group.visible=!1}init(){let e=Xr(`sardine`);for(let t=0;t<Qr.length;t++){let n=Qr[t],r=e.clone();Zr(r,n.count,this.rng,n.ellipsoid,n.size,new N(n.tint));let i={uSchoolCenter:{value:new E},uSchoolRight:{value:new E(1,0,0)},uSchoolUp:{value:new E(0,1,0)},uSchoolForward:{value:new E(0,0,1)}},a=H(this.shared,{vertexShader:W.fishVert,fragmentBody:W.fishFrag,uniforms:i,side:0}),o=zr(r,a,n.count,`Sardines_${n.name}`);Vr(o),this.group.add(o),this.schools.push({def:n,mesh:o,material:a,uniforms:i,center:new E(n.ax,n.ay,n.az),forward:new E(0,0,1),right:new E(1,0,0),up:new E(0,1,0)}),this.geometries.push(r),this.materials.push(a)}e.dispose(),this.group.visible=!0}update(e,t,n){this.cullDist=Math.min(90,Math.max(40,n.lifeDistance*.7));for(let n of this.schools){let r=n.def,i=e*r.speed+r.phase,a=r.ax+Math.sin(i)*r.rx+Math.sin(i*.41+1.7)*r.rx*.16,o=r.az+Math.cos(i*.83)*r.rz+Math.cos(i*.29+.4)*r.rz*.14,s=r.ay+Math.sin(i*.61+.8)*r.ry,c=this.getHeight(a,o)+6.5;s<c&&(s=c),s>-5&&(s=-5),n.center.set(a,s,o);let l=Math.cos(i)*r.rx+Math.cos(i*.41+1.7)*r.rx*.16*.41,u=-Math.sin(i*.83)*r.rz*.83-Math.sin(i*.29+.4)*r.rz*.14*.29,d=Math.cos(i*.61+.8)*r.ry*.61;this.tmpTangent.set(l,d,u),this.tmpTangent.lengthSq()<1e-6&&this.tmpTangent.set(0,0,1),n.forward.copy(this.tmpTangent).normalize(),n.right.crossVectors(this.upAxis,n.forward).normalize(),n.up.crossVectors(n.forward,n.right).normalize(),n.uniforms.uSchoolCenter.value.copy(n.center),n.uniforms.uSchoolForward.value.copy(n.forward),n.uniforms.uSchoolRight.value.copy(n.right),n.uniforms.uSchoolUp.value.copy(n.up);let f=t.position.distanceTo(n.center);n.mesh.visible=f<this.cullDist+9}let r=!1;for(let e of this.schools)if(e.mesh.visible){r=!0;break}this.group.visible=r}setQuality(e){let t=e.tier===`cinematic`||e.tier===`high`?1:e.tier===`balanced`?.75:.52;for(let e of this.schools)e.mesh.count=Math.max(40,Math.round(e.def.count*t))}dispose(){for(let e of this.geometries)e.dispose();for(let e of this.materials)e.dispose();this.group.clear()}};function ei(e){let t=new ee(.58,2),n=t.attributes.position,r=new E;for(let t=0;t<n.count;t++){r.set(n.getX(t),n.getY(t),n.getZ(t)),r.normalize();let i=Math.sin(r.x*17+e)*Math.sin(r.y*21+r.z*13),a=Math.sin(r.z*24-r.x*7),o=.58*(1+.075*i+.045*a);r.multiplyScalar(o),r.y=Math.max(r.y*.62,-.2),r.y+=.24,n.setXYZ(t,r.x*1.08,r.y,r.z)}return t.computeVertexNormals(),wr(t,(e,t,n)=>{let r=Math.sin(e*22+n*19)*Math.sin(n*17-t*8);return new N(`#7a6c3e`).lerp(new N(`#4f5b35`),.4+.35*r).multiplyScalar(.8+Math.max(0,t)*.25)}),t}function ti(e,t,n,r,i,a,o){let s=e=>{let t=Math.sin(e*127.1+o*311.7)*43758.5453;return t-Math.floor(t)},c=t.clone().addScaledVector(n,r);c.x+=(s(a+1)-.5)*r*.35,c.z+=(s(a+4)-.5)*r*.35,c.y+=r*.25;let l=t.clone().lerp(c,.5);l.x+=(s(a+9)-.5)*r*.3,l.z+=(s(a+13)-.5)*r*.3;let u=[t.clone(),l,c];if(e.push({geo:Fr({points:u,radii:[i,i*.72,i*.38],radial:4,color:e=>new N(`#6d5a39`).lerp(new N(`#d7b098`),e**1.4)})}),a<=0)return;let d=n.clone().normalize();for(let t=0;t<2;t++){let n=(s(a*7+t)-.5)*2.4,l=d.clone().applyAxisAngle(new E(0,1,0),n);l.y=Math.max(.18,l.y+(s(a+t+3)-.3)*.5),l.normalize(),ti(e,c,l,r*.62,i*.66,a-1,o+t*13)}}function ni(){let e=[],t=new E(0,0,0);for(let n=0;n<4;n++){let r=n/4*Math.PI*2+.3;ti(e,t,new E(Math.cos(r)*.55,1,Math.sin(r)*.55).normalize(),.54,.058,2,n*7+1)}return U(e)}function ri(){let e=[],t=[],n=[];for(let e=0;e<=4;e++){let r=e/4;t.push(new E(.06*Math.sin(r*3),r*.45,.04*Math.cos(r*2))),n.push(.11*(1-r*.55))}e.push({geo:Fr({points:t,radii:n,radial:4,color:()=>new N(`#766745`)})});let r=[],i=[],a=[],o=[];r.push(0,.51,0),i.push(.5,.5),a.push(.72,.65,.42);let s=e=>{let t=Math.sin(e*91.7+4.1)*43758.5453;return t-Math.floor(t)};for(let e=0;e<24;e++){let t=e/24*Math.PI*2,n=1.02+Math.sin(t*5+1.3)*.13+(s(e)-.5)*.12,o=.47+Math.sin(t*3)*.035;r.push(Math.cos(t)*n,o,Math.sin(t)*n),i.push(.5+Math.cos(t)*.5,.5+Math.sin(t)*.5);let c=new N(`#a28b58`).lerp(new N(`#c6b082`),s(e)*.5);a.push(c.r,c.g,c.b)}let c=r.length/3;r.push(0,.42,0),i.push(.5,.5),a.push(.3,.28,.21);for(let e=0;e<24;e++){let t=e/24*Math.PI*2,n=(1.02+Math.sin(t*5+1.3)*.13)*.94;r.push(Math.cos(t)*n,.41,Math.sin(t)*n),i.push(.5,.5),a.push(.28,.25,.18)}for(let e=0;e<24;e++){let t=(e+1)%24;o.push(0,1+e,1+t),o.push(c,c+1+t,c+1+e),o.push(1+e,c+1+e,1+t),o.push(1+t,c+1+e,c+1+t)}let u=new D;return u.setAttribute(`position`,new l(r,3)),u.setAttribute(`uv`,new l(i,2)),u.setAttribute(`aCol`,new l(a,3)),u.setIndex(o),u.computeVertexNormals(),e.push({geo:u}),U(e)}function ii(){let e=[];for(let t=0;t<9;t++){let n=-.95+t/8*1.9,r=.9+(1-Math.abs(n))*.45,i=Math.sin(n),a=Math.cos(n)*.9+.1,o=[],s=[];for(let e=0;e<6;e++){let n=e/5,c=n*r;o.push(new E(i*c+Math.sin(n*3.4+t)*.035,.05+a*c,Math.sin(n*2.1+t*1.7)*.045)),s.push(.022*(1-n*.72))}let c=new E(-a,i,0).normalize();e.push({geo:Pr({points:o,widths:s,side:c,color:e=>new N(`#4a1820`).lerp(new N(`#b85a52`),e**.8)})})}let t=new ee(.09,0);return t.scale(1.6,.8,1.2),wr(t,new N(`#2f1a18`)),e.push({geo:t}),U(e)}function ai(){let e=[];for(let t=0;t<5;t++){let n=t/5*Math.PI*2+.4,r=.17+t%2*.1,i=.55+t%3*.22,a=[];for(let e=0;e<=4;e++){let o=e/4;a.push(new E(Math.cos(n)*r*(.7+o*.3)+Math.sin(o*2+t)*.04,o*i,Math.sin(n)*r*(.7+o*.3)+Math.cos(o*2.3+t)*.04))}e.push({geo:Fr({points:a,radii:[.06,.05,.04,.033,.028],radial:4,color:e=>new N(`#7c4c26`).lerp(new N(`#c69a5e`),e)})})}return U(e)}function oi(){let e=[],t=new F(.16,.21,.13,8,1,!0);t.translate(0,.065,0),wr(t,new N(`#4a2a22`)),e.push({geo:t});for(let t=0;t<12;t++){let n=t/12*Math.PI*2+.1,r=.16+t%3*.03,i=[],a=[];for(let e=0;e<4;e++){let t=e/3,o=r+t*.11;i.push(new E(Math.cos(n)*o,.12+t*.26-t*t*.06,Math.sin(n)*o)),a.push(.017*(1-t*.7))}let o=new E(-Math.sin(n),0,Math.cos(n));e.push({geo:Pr({points:i,widths:a,side:o,color:e=>new N(`#6f2f2a`).lerp(new N(`#e0a07a`),e**.9)})})}return U(e)}function si(){let e=[],t=Ir({sections:[{z:.54,rx:.08,ry:.05,cy:.02},{z:.42,rx:.31,ry:.12,cy:.03},{z:.12,rx:.47,ry:.19,cy:.04},{z:-.22,rx:.42,ry:.17,cy:.03},{z:-.46,rx:.2,ry:.09,cy:.02}],radial:10,capStart:!0,capEnd:!0,color:(e,t,n,r)=>new N(`#2d321b`).lerp(new N(`#5a5126`),e*.6+Math.max(0,r)*1.2)});e.push({geo:t,part:0});let r=Ir({sections:[{z:.38,rx:.27,ry:.03,cy:-.1},{z:.1,rx:.39,ry:.035,cy:-.12},{z:-.28,rx:.32,ry:.03,cy:-.1}],radial:8,capEnd:!0,color:()=>new N(`#8a7c4b`)});e.push({geo:r,part:0});for(let t of[-1,1]){let n=Lr({outline:[[t*.2,.18],[t*.82,.3],[t*.98,.12],[t*.55,-.1],[t*.18,-.06]],thickness:.028,normalAxis:`y`,color:new N(`#4b4d31`)});n.translate(0,.015,.08),e.push({geo:n,part:t<0?1:2})}for(let t of[-1,1]){let n=Lr({outline:[[t*.16,.26],[t*.58,.32],[t*.48,.5],[t*.14,.44]],thickness:.022,normalAxis:`y`,color:new N(`#43422a`)});n.translate(0,.01,0),e.push({geo:n,part:t<0?3:4})}let i=new n(.12,7,5);return i.scale(1.05,.82,1.35),i.translate(0,.08,.62),wr(i,new N(`#545536`)),e.push({geo:i,part:5}),U(e)}function ci(){let e=[],t=Lr({outline:[[0,-.92],[1.2,-.73],[2.35,-.34],[2.62,0],[1.55,.55],[.38,.88],[-.38,.88],[-1.55,.55],[-2.62,0],[-2.35,-.34],[-1.2,-.73]],thickness:.055,normalAxis:`y`,color:new N(`#2a3238`)});e.push({geo:t});let r=new n(.36,9,6);r.scale(1,.55,1.9),r.translate(0,.055,.1),wr(r,new N(`#242c32`)),e.push({geo:r});for(let t of[-1,1]){let n=Lr({outline:[[t*.1,-.7],[t*.42,-.92],[t*.48,-.78],[t*.18,-.62]],thickness:.026,normalAxis:`y`,color:new N(`#313b42`)});e.push({geo:n})}let i=[],a=[];for(let e=0;e<6;e++){let t=e/5;i.push(new E(0,.02-t*.06,-.72-t*2.1)),a.push(.035*(1-t*.9))}return e.push({geo:Pr({points:i,widths:a,side:new E(1,0,0),color:()=>new N(`#2a3238`)})}),U(e)}function li(){let e=[],t=Ir({sections:[{z:1,rx:.01,ry:.012},{z:.78,rx:.085,ry:.07},{z:.45,rx:.15,ry:.135},{z:.05,rx:.18,ry:.165},{z:-.38,rx:.125,ry:.12},{z:-.72,rx:.06,ry:.06},{z:-.92,rx:.018,ry:.03}],radial:5,capStart:!0,capEnd:!0,color:(e,t,n,r)=>new N(`#3a3527`).lerp(new N(`#8a8468`),T.smoothstep(-r,0,.14))});e.push({geo:t});let n=Lr({outline:[[.28,.08],[.02,.28],[-.28,.1],[-.34,.04]],thickness:.02,normalAxis:`x`,color:new N(`#343024`)});e.push({geo:n});let r=Lr({outline:[[-.8,.02],[-1.02,.28],[-.9,0],[-1.05,-.18]],thickness:.018,normalAxis:`x`,color:new N(`#343024`)});e.push({geo:r});for(let t of[-1,1]){let n=Lr({outline:[[t*.1,.22],[t*.42,.02],[t*.3,-.12],[t*.1,-.06]],thickness:.014,normalAxis:`y`,color:new N(`#3c3728`)});e.push({geo:n})}return U(e)}var ui=class{group=new k;shared;getHeight;rng;capRng;materials=[];geometries=[];corals=[];turtles=null;turtleCount=2;manta=null;mantaMat=null;sharks=null;sharkCount=2;reefFish=[];occupied=[];clusters=[];cullDist=150;fishCull=90;upAxis=new E(0,1,0);tmpTangent=new E;tmpPos=new E;tmpMat=new e;qTilt=new P;qYaw=new P;slowAccum=0;turtleAccum=0;sharkAccum=0;static V_REEF=new E(I.reef.x,-I.reef.depth,I.reef.z);static V_KELP=new E(I.kelp.x,-I.kelp.depth,I.kelp.z);constructor(e,t){this.shared=e,this.getHeight=t,this.rng=yr(49175063),this.capRng=yr(0x7a1c0de),this.group.name=`CoralTerrace`,this.group.visible=!1}init(){this.buildClusters(),this.buildCorals(),this.buildTurtles(),this.buildManta(),this.buildSharks(),this.buildReefFish(),this.group.visible=!0}benthicMaterial(e,t,n,r=!1){let i=H(this.shared,{vertexShader:W.benthicVert,fragmentBody:W.benthicFrag,side:r?2:0,uniforms:{uSway:{value:e},uCausticStrength:{value:t},uTrans:{value:n},uRough:{value:.55},uPigment:{value:1}}});return this.materials.push(i),i}buildClusters(){if(this.clusters.length>0)return;let e=I.reef.x,t=I.reef.z,n=yr(335591),r=0;for(;this.clusters.length<16&&r++<1400;){let r=n.next()*Math.PI*2,i=7+Math.sqrt(n.next())*56,a=e+Math.cos(r)*i,o=t+Math.sin(r)*i;if(Math.hypot(a-Ft.x,o-Ft.z)<24)continue;let s=this.getHeight(a,o);if(s>-26||s<-70||br(a,o,e,t)<.24)continue;let c=!0;for(let e=0;e<this.clusters.length;e++){let t=this.clusters[e];if(Math.hypot(t.x-a,t.z-o)<t.r+6){c=!1;break}}c&&this.clusters.push({x:a,z:o,r:4.2+n.next()*4.8})}if(this.clusters.length<4){let n=[[-22,10],[18,-12],[8,26],[-14,-22],[30,18],[-28,-8]];for(let r=0;r<n.length;r++){let i=e+n[r][0],a=t+n[r][1];this.getHeight(i,a)>-10||this.clusters.push({x:i,z:a,r:6.5})}}}samplePlacement(e){let t=[],n=I.reef.x,r=I.reef.z,i=e.count*26,a=new E,o=()=>{if(this.clusters.length>0&&this.rng.next()<.86){let e=this.clusters[this.rng.int(0,this.clusters.length)],t=this.rng.next()*Math.PI*2,n=Math.sqrt(this.rng.next())*e.r;return[e.x+Math.cos(t)*n,e.z+Math.sin(t)*n]}let t=this.rng.next()*Math.PI*2,i=Math.sqrt(this.rng.next())*e.radius;return[n+Math.cos(t)*i,r+Math.sin(t)*i]};for(let s=0;s<i&&t.length<e.count;s++){let[i,s]=o();if(Math.hypot(i-Ft.x,s-Ft.z)<22)continue;let c=this.getHeight(i,s);if(c>e.depthMin||c<e.depthMax)continue;let l=br(i,s,n,r);if(l<.08||this.rng.next()>.3+l||e.preferSlope&&Sr(this.getHeight,i,s)<.09)continue;let u=e.minDistance??1.5,d=!1;for(let e=0;e<this.occupied.length;e++){let t=this.occupied[e];if(Math.abs(t.x-i)<u&&Math.abs(t.z-s)<u&&Math.hypot(t.x-i,t.z-s)<u){d=!0;break}}d||(this.occupied.push({x:i,z:s}),xr(this.getHeight,i,s,a),t.push({x:i,y:c,z:s,yaw:this.rng.next()*Math.PI*2,scale:this.rng.range(e.scaleMin,e.scaleMax),phase:this.rng.next()*Math.PI*2,normal:a.clone(),tint:e.tint()}))}for(let i=0;t.length<e.count&&i<e.count*12;i++){let i,o;if(this.clusters.length>0){let e=this.clusters[this.rng.int(0,this.clusters.length)],t=this.rng.next()*Math.PI*2,n=Math.sqrt(this.rng.next())*e.r;i=e.x+Math.cos(t)*n,o=e.z+Math.sin(t)*n}else{let t=this.rng.next()*Math.PI*2,a=Math.sqrt(this.rng.next())*e.radius;i=n+Math.cos(t)*a,o=r+Math.sin(t)*a}let s=this.getHeight(i,o);s>e.depthMin||s<e.depthMax||this.rng.next()>.55||(xr(this.getHeight,i,o,a),t.push({x:i,y:s,z:o,yaw:this.rng.next()*Math.PI*2,scale:this.rng.range(e.scaleMin,e.scaleMax),phase:this.rng.next()*Math.PI*2,normal:a.clone(),tint:e.tint()}))}return t}buildInstanced(e,t,n,r){let i=new Float32Array(n.length),a=new Float32Array(n.length*3),o=zr(e,t,n.length,r);return n.forEach((e,t)=>{this.qTilt.setFromUnitVectors(this.upAxis,e.normal),Br(o,t,e.x,e.y,e.z,e.yaw,e.scale,this.qTilt),i[t]=e.phase,a[t*3]=e.tint.r,a[t*3+1]=e.tint.g,a[t*3+2]=e.tint.b}),e.setAttribute(`aPhase`,new w(i,1)),e.setAttribute(`aTint`,new w(a,3)),Vr(o),this.group.add(o),this.geometries.push(e),this.corals.push({mesh:o,count:n.length}),o}buildCorals(){let e=this.benthicMaterial(0,1,.08),t=this.benthicMaterial(.13,.8,.16,!0),n=this.benthicMaterial(.02,.55,.1,!0),r=this.benthicMaterial(.2,.4,.55,!0),i=this.samplePlacement({count:80,radius:132,depthMin:-14,depthMax:-82,scaleMin:.72,scaleMax:1.35,tint:()=>new N().setHSL(this.rng.range(.09,.13),this.rng.range(.18,.34),this.rng.range(.3,.42))});this.buildInstanced(ei(3),e,i,`BrainCoral`);let a=this.samplePlacement({count:120,radius:136,depthMin:-12,depthMax:-78,scaleMin:.65,scaleMax:1.5,tint:()=>new N().setHSL(this.rng.range(.03,.08),this.rng.range(.24,.42),this.rng.range(.34,.48))});this.buildInstanced(ni(),e,a,`StaghornCoral`);let o=this.samplePlacement({count:50,radius:130,depthMin:-16,depthMax:-86,scaleMin:.7,scaleMax:1.25,tint:()=>new N().setHSL(this.rng.range(.07,.11),this.rng.range(.16,.3),this.rng.range(.28,.4))});this.buildInstanced(ri(),e,o,`TableCoral`);let s=this.samplePlacement({count:100,radius:138,depthMin:-18,depthMax:-90,preferSlope:!0,scaleMin:.6,scaleMax:1.45,tint:()=>new N().setHSL(this.rng.range(.94,1),this.rng.range(.25,.45),this.rng.range(.3,.42))});this.buildInstanced(ii(),t,s,`SeaFans`);let c=this.samplePlacement({count:90,radius:132,depthMin:-14,depthMax:-88,scaleMin:.55,scaleMax:1.28,tint:()=>new N().setHSL(this.rng.range(.06,.1),this.rng.range(.28,.52),this.rng.range(.28,.42))});this.buildInstanced(ai(),n,c,`TubeSponges`);let l=this.samplePlacement({count:260,radius:134,depthMin:-14,depthMax:-84,minDistance:.9,scaleMin:.5,scaleMax:1.15,tint:()=>new N().setHSL(this.rng.range(.95,1.02),this.rng.range(.3,.55),this.rng.range(.34,.48))});this.buildInstanced(oi(),r,l,`Anemones`)}buildTurtles(){let e=H(this.shared,{vertexShader:W.turtleVert,fragmentBody:W.turtleFrag,side:2}),t=si(),n=new Float32Array([.4,2.7]);t.setAttribute(`aPhase`,new w(n,1)),this.turtles=zr(t,e,2,`GreenSeaTurtles`),Vr(this.turtles),this.group.add(this.turtles),this.materials.push(e),this.geometries.push(t),this.updateTurtles(0)}buildManta(){let e=H(this.shared,{vertexShader:W.mantaVert,fragmentBody:W.mantaFrag,side:2,uniforms:{uPhase:{value:1.1}}}),t=ci();this.manta=new O(t,e),this.manta.name=`MantaRay`,this.manta.frustumCulled=!1,this.manta.scale.setScalar(1),this.group.add(this.manta),this.mantaMat=e,this.materials.push(e),this.geometries.push(t)}buildSharks(){let e=H(this.shared,{vertexShader:W.sharkVert,fragmentBody:W.sharkFrag,side:2}),t=li(),n=new Float32Array([1.3,4.1]),r=new Float32Array([1,1,1,.85,.9,.86]);t.setAttribute(`aPhase`,new w(n,1)),t.setAttribute(`aTint`,new w(r,3)),this.sharks=zr(t,e,2,`LeopardSharks`),Vr(this.sharks),this.group.add(this.sharks),this.materials.push(e),this.geometries.push(t),this.updateSharks(0)}buildReefFish(){let e=[{name:`Yellowtail`,count:120,ax:I.reef.x-18,ay:-34,az:I.reef.z+14,rx:16,ry:2,rz:13,speed:.07,phase:1.2,ellipsoid:{x:4.6,y:1.3,z:5.2},size:[.42,.62],tint:`#c9b64f`},{name:`Chromis`,count:80,ax:I.reef.x+10,ay:-41,az:I.reef.z-8,rx:7,ry:1.1,rz:6,speed:.085,phase:3.6,ellipsoid:{x:1.9,y:.8,z:2.3},size:[.12,.19],tint:`#5f8f95`}];for(let t of e){let e=Xr(t.name===`Yellowtail`?`yellowtail`:`chromis`);Zr(e,t.count,this.capRng,t.ellipsoid,t.size,new N(t.tint));let n={uSchoolCenter:{value:new E},uSchoolRight:{value:new E(1,0,0)},uSchoolUp:{value:new E(0,1,0)},uSchoolForward:{value:new E(0,0,1)}},r=H(this.shared,{vertexShader:W.fishVert,fragmentBody:W.fishFrag,uniforms:n}),i=zr(e,r,t.count,`ReefFish_${t.name}`);Vr(i),this.group.add(i),this.materials.push(r),this.geometries.push(e),this.reefFish.push({...t,mesh:i,material:r,uniforms:n,center:new E(t.ax,t.ay,t.az),forward:new E(0,0,1),right:new E(1,0,0),up:new E(0,1,0)})}}update(e,t,n,r){this.cullDist=Math.min(180,Math.max(90,r.lifeDistance*1.3)),this.fishCull=Math.min(90,Math.max(40,r.lifeDistance*.7));let i=n.position,a=Math.hypot(i.x-I.reef.x,i.z-I.reef.z),o=Math.hypot(i.x-I.kelp.x,i.z-I.kelp.z);if(this.group.visible=a<this.cullDist||o<this.cullDist,!this.group.visible)return;let s=a<this.cullDist;this.turtles&&(this.turtles.visible=s||o<this.cullDist),this.sharks&&(this.sharks.visible=s),this.updateManta(e),this.manta&&(this.manta.visible=this.manta.position.distanceTo(i)<120),this.updateReefFish(e,n),this.turtleAccum+=t,this.turtleAccum>=.1&&(this.turtleAccum=0,this.updateTurtles(e)),this.sharkAccum+=t,this.sharkAccum>=.12&&(this.sharkAccum=0,this.updateSharks(e));for(let e of this.corals)e.mesh.visible=a<this.cullDist}updateManta(e){if(!this.manta)return;let t=this.manta,n=I.kelp.x,r=I.kelp.z-25,i=e*.047+.8,a=n+Math.cos(i)*38,o=r+Math.sin(i*.87)*27,s=-13.5+Math.sin(i*.47)*2.2;this.tmpPos.set(a,s,o);let c=-Math.sin(i)*38*.047,l=Math.cos(i*.87)*27*.87*.047,u=Math.cos(i*.47)*2.2*.47;this.tmpTangent.set(c,u,l),Hr(this.tmpPos,this.tmpTangent,this.tmpMat,1),t.position.copy(this.tmpPos),t.quaternion.setFromRotationMatrix(this.tmpMat)}updateTurtles(e){if(this.turtles){for(let t=0;t<2;t++){let n=t===0,r=n?I.reef.x-24:I.kelp.x+20,i=n?I.reef.z+18:I.kelp.z-40,a=n?.036:.052,o=e*a+t*2.4,s=r+Math.cos(o)*(n?12:22),c=i+Math.sin(o)*(n?9:17),l=this.getHeight(s,c),u=n?l+1.15:-8.5+Math.sin(o*.7)*1.3,d=Math.max(l+1.05,u);this.tmpPos.set(s,d,c);let f=-Math.sin(o)*(n?12:22)*a,p=Math.cos(o)*(n?9:17)*a,m=n?0:Math.cos(o*.7)*1.3*.7*a;this.tmpTangent.set(f,m,p),Hr(this.tmpPos,this.tmpTangent,this.tmpMat,n?.9:1),this.turtles.setMatrixAt(t,this.tmpMat)}this.turtles.instanceMatrix.needsUpdate=!0}}updateSharks(e){if(this.sharks){for(let t=0;t<2;t++){let n=I.reef.x-(t===0?5:40),r=I.reef.z+(t===0?30:-25),i=t===0?22:32,a=t===0?16:24,o=t===0?.055:.041,s=e*o+t*3,c=n+Math.cos(s)*i,l=r+Math.sin(s)*a,u=this.getHeight(c,l)+2.4;this.tmpPos.set(c,u,l);let d=-Math.sin(s)*i*o,f=Math.cos(s)*a*o;this.tmpTangent.set(d,0,f),Hr(this.tmpPos,this.tmpTangent,this.tmpMat,t===0?1:.88),this.sharks.setMatrixAt(t,this.tmpMat)}this.sharks.instanceMatrix.needsUpdate=!0}}updateReefFish(e,t){for(let n of this.reefFish){if(!n.mesh)continue;let r=e*n.speed+n.phase,i=n.ax+Math.sin(r)*n.rx+Math.sin(r*.39+1.1)*n.rx*.12,a=n.az+Math.cos(r*.86)*n.rz,o=n.ay+Math.sin(r*.63+.7)*n.ry,s=this.getHeight(i,a)+4.2;o<s&&(o=s),n.center.set(i,o,a);let c=Math.cos(r)*n.rx,l=-Math.sin(r*.86)*n.rz*.86,u=Math.cos(r*.63+.7)*n.ry*.63;this.tmpTangent.set(c,u,l),this.tmpTangent.lengthSq()<1e-6&&this.tmpTangent.set(0,0,1),n.forward.copy(this.tmpTangent).normalize(),n.right.crossVectors(this.upAxis,n.forward).normalize(),n.up.crossVectors(n.forward,n.right).normalize(),n.uniforms.uSchoolCenter.value.copy(n.center),n.uniforms.uSchoolForward.value.copy(n.forward),n.uniforms.uSchoolRight.value.copy(n.right),n.uniforms.uSchoolUp.value.copy(n.up);let d=t.position.distanceTo(n.center);n.mesh.visible=d<this.fishCull+8}}setQuality(e){let t=e.tier===`cinematic`||e.tier===`high`?1:e.tier===`balanced`?.76:.5,n=[80,120,50,100,90,260];this.corals.forEach((e,r)=>{e.mesh.count=Math.max(8,Math.round((n[r]??e.count)*t))}),this.turtles&&(this.turtles.count=this.turtleCount),this.sharks&&(this.sharks.count=this.sharkCount);for(let e of this.reefFish)e.mesh&&(e.mesh.count=Math.max(20,Math.round(e.count*t)))}dispose(){for(let e of this.geometries)e.dispose();for(let e of this.materials)e.dispose();this.group.clear()}},di=60;function fi(){let e=[{r:.17,y:0},{r:.162,y:.024},{r:.138,y:.06},{r:.098,y:.095},{r:.05,y:.12},{r:0,y:.132}],t=[],n=[],r=[],i=[],a=new N;for(let i=0;i<e.length;i++){let o=e[i];for(let s=0;s<=18;s++){let c=s/18*Math.PI*2,l=1+Math.sin(c*8)*.045;t.push(Math.cos(c)*o.r*l,o.y,Math.sin(c)*o.r*l),n.push(s/18,i/(e.length-1)),a.set(`#b9c2c1`).lerp(new N(`#d7b7bd`),.25+.3*Math.sin(c*3+i)),r.push(a.r,a.g,a.b)}}for(let t=0;t<e.length-1;t++)for(let e=0;e<18;e++){let n=t*19+e,r=n+18+1;i.push(n,n+1,r,n+1,r+1,r)}let o=t.length/3;t.push(0,-.018,0),n.push(.5,.5),r.push(.36,.38,.38);for(let e=0;e<18;e++){let i=e/18*Math.PI*2;t.push(Math.cos(i)*.148,-.01,Math.sin(i)*.148),n.push(.5,.5),r.push(.44,.44,.43)}for(let e=0;e<18;e++){let t=(e+1)%18;i.push(o,o+1+e,o+1+t)}let s=new D;return s.setAttribute(`position`,new l(t,3)),s.setAttribute(`uv`,new l(n,2)),s.setAttribute(`aCol`,new l(r,3)),s.setIndex(i),s.computeVertexNormals(),s}function pi(){let e=[];for(let t=0;t<4;t++){let n=t/4*Math.PI*2+.2,r=Math.cos(n),i=Math.sin(n),a=[],o=[];for(let e=0;e<9;e++){let n=e/8,s=.15+n*.1;a.push(new E(r*s+Math.sin(n*5+t)*.035*n,-.005-n*.95,i*s+Math.cos(n*4.3+t)*.035*n)),o.push(.013*(1-n*.82))}let s=new E(-i,0,r);e.push({geo:Pr({points:a,widths:o,side:s,color:e=>new N(`#c7bfb7`).lerp(new N(`#ad8e93`),e*.6)})})}for(let t=0;t<4;t++){let n=t/4*Math.PI*2+.75,r=Math.cos(n),i=Math.sin(n),a=[],o=[];for(let e=0;e<7;e++){let n=e/6,s=.07+n*.05;a.push(new E(r*s+Math.sin(n*7+t)*.03,-.01-n*.34,i*s+Math.cos(n*6.1+t)*.03)),o.push(.027*Math.sin(Math.PI*(.15+n*.8))*(1-n*.35))}let s=new E(-i,0,r);e.push({geo:Pr({points:a,widths:o,side:s,color:e=>new N(`#b99e9c`).lerp(new N(`#d9b9b4`),e)})})}return U(e)}var mi=class{group=new k;shared;rng;getHeight;bell=null;tentacles=null;bellMat=null;tentMat=null;bellGeo=null;tentGeo=null;count=di;cullDist=170;constructor(e,t){this.shared=e,this.getHeight=t,this.rng=yr(31530773),this.group.name=`MoonJellies`,this.group.visible=!1}init(){let e=[],t=new Float32Array(di),n=new Float32Array(di),r=new Float32Array(di);for(let i=0;i<di;i++){let a,o,s;i<24?(a=I.kelp.x+this.rng.range(-115,115),o=I.kelp.z+this.rng.range(-95,115),s=this.rng.range(-6,-24)):i<46?(a=I.reef.x+this.rng.range(-110,110),o=I.reef.z+this.rng.range(-110,110),s=this.rng.range(-20,-44)):(a=I.wreck.x+this.rng.range(-80,80),o=I.wreck.z+this.rng.range(-80,80),s=this.rng.range(-140,-285));let c=this.getHeight(a,o),l=Math.min(-2.2,Math.max(c+2.6,s));e.push(a,l,o),t[i]=this.rng.next()*Math.PI*2,n[i]=this.rng.range(.72,1.55),r[i]=this.rng.next()}this.bellGeo=fi(),this.tentGeo=pi();for(let i of[this.bellGeo,this.tentGeo])i.setAttribute(`aBase`,new w(new Float32Array(e),3)),i.setAttribute(`aPhase`,new w(new Float32Array(t),1)),i.setAttribute(`aJScale`,new w(new Float32Array(n),1)),i.setAttribute(`aHue`,new w(new Float32Array(r),1));this.bellMat=H(this.shared,{vertexShader:W.jellyBellVert,fragmentBody:W.jellyBellFrag,side:2,transparent:!0,depthWrite:!1}),this.tentMat=H(this.shared,{vertexShader:W.jellyTentacleVert,fragmentBody:W.jellyTentacleFrag,side:2,transparent:!0,depthWrite:!1}),this.bell=zr(this.bellGeo,this.bellMat,di,`JellyBells`),this.bell.renderOrder=6,this.tentacles=zr(this.tentGeo,this.tentMat,di,`JellyTentacles`),this.tentacles.renderOrder=7,Vr(this.bell),Vr(this.tentacles),this.group.add(this.bell,this.tentacles),this.group.visible=!0}update(e,t){this.cullDist=Math.min(180,Math.max(80,t.lifeDistance*1.3));let n=e.position,r=Math.hypot(n.x-I.kelp.x,n.z-I.kelp.z),i=Math.hypot(n.x-I.reef.x,n.z-I.reef.z),a=Math.hypot(n.x-I.wreck.x,n.z-I.wreck.z);this.group.visible=r<this.cullDist||i<this.cullDist||a<this.cullDist}setQuality(e){this.count=e.tier===`cinematic`||e.tier===`high`?60:e.tier===`balanced`?42:26,this.bell&&(this.bell.count=this.count),this.tentacles&&(this.tentacles.count=this.count)}dispose(){this.bellGeo?.dispose(),this.tentGeo?.dispose(),this.bellMat?.dispose(),this.tentMat?.dispose(),this.group.clear()}},hi=[{cx:I.whales.x-18,cz:I.whales.z-52,rx:72,rz:42,speed:.023,phase:1.1,yBase:0,yAmp:6.5,roll:.05},{cx:I.whales.x+55,cz:I.whales.z-15,rx:105,rz:68,speed:.0165,phase:3.4,yBase:-9,yAmp:5,roll:.035},{cx:I.whales.x-20,cz:I.whales.z+40,rx:58,rz:40,speed:.026,phase:5.2,yBase:-24,yAmp:4,roll:.04}];function gi(){let e=[{z:7,rx:.04,ry:.06,cy:-.05},{z:6.75,rx:.4,ry:.42,cy:-.08},{z:6.3,rx:.82,ry:.8,cy:-.12},{z:5.7,rx:1.16,ry:1.08,cy:-.16},{z:4.9,rx:1.42,ry:1.3,cy:-.18},{z:3.9,rx:1.58,ry:1.45,cy:-.16},{z:2.6,rx:1.69,ry:1.55,cy:-.12},{z:1.2,rx:1.72,ry:1.58,cy:-.1},{z:-.3,rx:1.64,ry:1.55,cy:-.08},{z:-1.8,rx:1.44,ry:1.42,cy:-.06},{z:-3.1,rx:1.12,ry:1.16,cy:-.04},{z:-4.25,rx:.76,ry:.86,cy:-.02},{z:-5.25,rx:.43,ry:.55,cy:0},{z:-6.1,rx:.22,ry:.3,cy:0},{z:-6.75,rx:.1,ry:.14,cy:0}],t=[];for(let n=0;n<=30;n++){let r=7-n/30*13.75,i=e[0],a=e[e.length-1];for(let t=0;t<e.length-1;t++)if(r<=e[t].z&&r>=e[t+1].z){i=e[t],a=e[t+1];break}let o=i.z-a.z||1,s=T.clamp((i.z-r)/o,0,1),c=s*s*(3-2*s);t.push({z:r,rx:T.lerp(i.rx,a.rx,c),ry:T.lerp(i.ry,a.ry,c),cy:T.lerp(i.cy,a.cy,c)})}return t}function _i(){let e=[],t=Ir({sections:gi(),radial:20,capStart:!0,capEnd:!0,color:(e,t,n,r)=>new N(`#1a2226`).lerp(new N(`#9a9c93`),T.smoothstep(-r,-.5,1.1))});e.push({geo:t,part:0});for(let t of[-1,1]){let n=Lr({outline:[[t*1.3,1.05],[t*2.1,1.22],[t*2.7,1.05],[t*3.08,.78],[t*3.35,.4],[t*3.3,.1],[t*2.85,-.1],[t*2.28,-.55],[t*1.8,-.82],[t*1.28,-.45],[t*1.05,.1]].map(([e,t])=>[e,-t]),thickness:.075,normalAxis:`y`,color:new N(`#c2c1b5`)});n.rotateZ(t*-.46),n.rotateY(t*.16),n.translate(0,-.55,1.55),e.push({geo:n,part:t<0?1:2})}let n=Lr({outline:[[0,-5.85],[.62,-6.05],[1.55,-6.65],[2.3,-7.1],[2.05,-7.55],[1.1,-7.28],[.3,-7.02],[0,-7.2],[-.3,-7.02],[-1.1,-7.28],[-2.05,-7.55],[-2.3,-7.1],[-1.55,-6.65],[-.62,-6.05]].map(([e,t])=>[e,-t]),thickness:.1,normalAxis:`y`,color:new N(`#242c2f`)});n.translate(0,-.02,0),e.push({geo:n,part:3});let r=Lr({outline:[[.3,.1],[.08,.42],[-.2,.12],[-.28,.04]],thickness:.05,normalAxis:`x`,color:new N(`#1d2529`)});r.translate(0,1.25,-2.6),e.push({geo:r,part:4});let i=[];for(let e=0;e<12;e++){let t=e*2.399,n=5.9+e%4*.34,r=.25+e%3*.12,a=new Je(.075+e%2*.025,0);a.translate(Math.cos(t)*r,.22+Math.sin(t*1.7)*.18,n),wr(a,new N(`#7d8178`)),i.push({geo:a,part:5})}for(let t of i)e.push(t);return U(e)}function vi(){let e=[],t=Ir({sections:[{z:7,rx:.06,ry:.08},{z:5.8,rx:1.15,ry:1.05},{z:3,rx:1.68,ry:1.55},{z:0,rx:1.62,ry:1.52},{z:-3.2,rx:1.05,ry:1.1},{z:-5.5,rx:.35,ry:.44},{z:-6.7,rx:.08,ry:.12}],radial:7,capStart:!0,capEnd:!0,color:()=>new N(`#2a3337`)});e.push({geo:t,part:0});let n=[[1.2,1.2],[3.2,.2],[2.2,-.6],[1,.1]];for(let t of[-1,1]){let r=Lr({outline:n.map(([e,n])=>[t*e,-n]),thickness:.04,normalAxis:`y`,color:new N(`#343c40`)});r.rotateZ(t*-.46),r.rotateY(t*.16),r.translate(0,-.55,1.5),e.push({geo:r,part:t<0?1:2})}let r=Lr({outline:[[0,-6],[2.2,-7.2],[1.2,-7.6],[0,-7.3],[-1.2,-7.6],[-2.2,-7.2]].map(([e,t])=>[e,-t]),thickness:.08,normalAxis:`y`,color:new N(`#2c3438`)});return e.push({geo:r,part:3}),U(e)}var yi=class{group=new k;anchor=new E(I.whales.x,-I.whales.depth,I.whales.z);shared;rng;getHeight;hero=null;far=null;heroMat=null;heroGeo=null;farGeo=null;heroPhases=null;farPhases=null;whales=[];accum=1;cullDist=300;tmpPos=new E;tmpTangent=new E;tmpMat=new e;tmpRoll=new e;constructor(e,t){this.shared=e,this.getHeight=t,this.rng=yr(2590),this.group.name=`HumpbackPod`,this.group.visible=!1}init(){this.heroMat=H(this.shared,{vertexShader:W.whaleVert,fragmentBody:W.whaleFrag,side:2}),this.heroGeo=_i(),this.farGeo=vi();let e=new Float32Array(3),t=new Float32Array(3);this.heroPhases=new w(e,1),this.farPhases=new w(t,1),this.heroGeo.setAttribute(`aPhase`,this.heroPhases),this.farGeo.setAttribute(`aPhase`,this.farPhases);let n=new Float32Array([1,1,1,.9,.92,.92,1.05,1.02,.98]);this.heroGeo.setAttribute(`aTint`,new w(n,3)),this.farGeo.setAttribute(`aTint`,new w(n,3)),this.hero=zr(this.heroGeo,this.heroMat,3,`WhalesHero`),this.far=zr(this.farGeo,this.heroMat,3,`WhalesFar`),Vr(this.hero),Vr(this.far),this.group.add(this.hero,this.far);for(let e=0;e<3;e++)this.whales.push({path:hi[e],phase:this.rng.next()*Math.PI*2});let r=this.heroPhases.array;for(let e=0;e<3;e++)this.poseWhale(e,0),this.hero.setMatrixAt(e,this.tmpMat),r[e]=this.whales[e].phase;this.hero.count=3,this.far.count=0,this.hero.visible=!0,this.far.visible=!1,this.hero.instanceMatrix.needsUpdate=!0,this.heroPhases.needsUpdate=!0,this.group.visible=!1,this.accum=1}poseWhale(e,t){let n=this.whales[e].path,r=t*n.speed+n.phase,i=n.cx+Math.cos(r)*n.rx,a=n.cz+Math.sin(r)*n.rz,o=this.whaleY(i,a,n.yBase+Math.sin(r*.47+1.4)*n.yAmp);this.tmpPos.set(i,o,a);let s=-Math.sin(r)*n.rx*n.speed,c=Math.cos(r)*n.rz*n.speed,l=Math.cos(r*.47+1.4)*n.yAmp*.47*n.speed;this.tmpTangent.set(s,l,c),Hr(this.tmpPos,this.tmpTangent,this.tmpMat,1);let u=Math.sin(r*.7+n.phase)*n.roll;this.tmpRoll.makeRotationZ(u),this.tmpMat.multiply(this.tmpRoll)}whaleY(e,t,n){let r=this.getHeight(e,t);return Math.min(-12,Math.max(r+10,-I.whales.depth+n))}update(e,t,n,r){if(!this.hero||!this.far)return;this.cullDist=Math.min(340,Math.max(180,r.lifeDistance*2.2));let i=Math.hypot(n.position.x-this.anchor.x,n.position.z-this.anchor.z);if(this.group.visible=i<this.cullDist,!this.group.visible||(this.accum+=t,this.accum<.05))return;this.accum=0;let a=0,o=0,s=this.heroPhases.array,c=this.farPhases.array;for(let t=0;t<3;t++){this.poseWhale(t,e);let r=this.whales[t];n.position.distanceTo(this.tmpPos)<82?(this.hero.setMatrixAt(a,this.tmpMat),s[a]=r.phase,a++):(this.far.setMatrixAt(o,this.tmpMat),c[o]=r.phase,o++)}this.hero.count=a,this.far.count=o,this.hero.visible=a>0,this.far.visible=o>0,this.hero.instanceMatrix.needsUpdate=!0,this.far.instanceMatrix.needsUpdate=!0,this.heroPhases.needsUpdate=!0,this.farPhases.needsUpdate=!0}setQuality(e){this.cullDist=Math.min(340,Math.max(180,e.lifeDistance*2.2))}dispose(){this.heroGeo?.dispose(),this.farGeo?.dispose(),this.heroMat?.dispose(),this.group.clear()}};function bi(){let e=[],t=Ir({sections:[{z:-.02,rx:.105,ry:.118,cy:-.01},{z:.1,rx:.15,ry:.168,cy:-.005},{z:.28,rx:.163,ry:.18,cy:0},{z:.48,rx:.148,ry:.162,cy:0},{z:.66,rx:.108,ry:.124,cy:0},{z:.82,rx:.052,ry:.068,cy:0},{z:.92,rx:.014,ry:.02,cy:0}],radial:7,capEnd:!0,color:(e,t,n,r)=>{let i=T.smoothstep(r,-.02,.16);return new N(`#7a3a28`).lerp(new N(`#d8c9b4`),i*.55).lerp(new N(`#a44c30`),Math.max(0,Math.sin(e*10+t*3))*.18)}});e.push({geo:t,part:0});let r=new n(.105,7,6);r.scale(1,.95,.9),r.translate(0,0,-.055),wr(r,(e,t,n)=>new N(`#8c4a32`).lerp(new N(`#e0d3bd`),T.smoothstep(t,0,.1)*.4)),e.push({geo:r,part:0});for(let t=0;t<10;t++){let r=t>=8,i=t%8/8*Math.PI*2+.09,a=r?.09:.07,o=r?.86:.46+t%3*.05,s=[new E(Math.cos(i)*a,Math.sin(i)*a-.01,-.09)],c=r?4:3;for(let e=1;e<=c;e++){let t=e/c,n=a+t**1.6*(r?.055:.115);s.push(new E(Math.cos(i)*n,Math.sin(i)*n-t*.035-t*t*.02,-.09-t*o))}let l=s.map((e,t)=>(r?.02:.024)*(1-t/c*.88));if(e.push({geo:Fr({points:s,radii:l,radial:3,color:e=>new N(`#b86749`).lerp(new N(`#e5c7ae`),e**1.6)}),part:1}),r){let t=new n(.024,4,3);t.scale(1,.7,1.9),t.translate(s[s.length-1].x,s[s.length-1].y,s[s.length-1].z+.02),wr(t,new N(`#d8b295`)),e.push({geo:t,part:1})}}for(let t of[-1,1]){let n=new le,r=[[0,0],[t*.2,-.26],[t*.1,-.34],[0,-.1]];n.moveTo(r[0][0],r[0][1]);for(let e=1;e<r.length;e++)n.lineTo(r[e][0],r[e][1]);n.closePath();let i=new u(n);i.rotateX(-Math.PI/2),i.translate(0,0,.84),wr(i,new N(`#9a5139`)),e.push({geo:i,part:2})}return U(e)}function xi(){let e=[],t=Ir({sections:[{z:.19,rx:.012,ry:.012},{z:.13,rx:.052,ry:.058},{z:.04,rx:.083,ry:.08},{z:-.06,rx:.07,ry:.074},{z:-.14,rx:.036,ry:.048},{z:-.2,rx:.01,ry:.02}],radial:6,capStart:!0,capEnd:!0,color:(e,t,n,r)=>new N(`#2a2118`).lerp(new N(`#4a3726`),T.smoothstep(r,-.04,.06)*.6)});e.push({geo:t,part:0});for(let t of[-1,1]){let n=new be(.035,.075,3);n.rotateZ(t*1.9),n.rotateY(t*.5),n.translate(t*.062,-.03,-.01),wr(n,new N(`#33291d`)),e.push({geo:n,part:0})}let r=[],i=[];for(let e=0;e<=5;e++){let t=e/5;r.push(new E(Math.sin(t*2.4)*.012,.055+t*.13-t*t*.03,.055+t*.17)),i.push(.007*(1-t*.55))}e.push({geo:Fr({points:r,radii:i,radial:2,color:()=>new N(`#3a2f22`)}),part:1});let a=r[r.length-1],o=new n(.026,5,4);o.translate(a.x,a.y+.01,a.z+.01),wr(o,new N(1,1,1)),e.push({geo:o,part:2});for(let t=0;t<5;t++){let n=new be(.0035,.016,3);n.translate(-.028+t*.014,-.038,.095+t%2*.006),n.rotateX(.4),wr(n,new N(`#b8ac91`)),e.push({geo:n,part:0})}return U(e)}function Si(){let e=[],t=new n(.095,9,7);t.scale(1,.92,1.05),t.translate(0,.03,0),wr(t,(e,t,n)=>{let r=T.smoothstep(t,-.05,.12);return new N(`#8c3520`).lerp(new N(`#d98a68`),r*.55+Math.max(0,Math.sin(e*60+n*40))*.06)}),e.push({geo:t,part:0});for(let t=0;t<8;t++){let n=t/8*Math.PI*2+.12,r=[];for(let e=0;e<=4;e++){let t=e/4,i=.035+t*.055;r.push(new E(Math.cos(n)*i,-.005-t*.19-t*t*.03,Math.sin(n)*i))}e.push({geo:Fr({points:r,radii:[.017,.014,.01,.006,.002],radial:3,color:e=>new N(`#a34528`).lerp(new N(`#e7a383`),e**1.2)}),part:1})}for(let t of[-1,1]){let r=new n(.062,6,5);r.scale(1.15,.9,.42),r.translate(t*.085,.045,.012),wr(r,(e,t,n)=>new N(`#b25434`).lerp(new N(`#e8b191`),T.smoothstep(t,0,.1)*.5+Math.abs(e)*1.2)),e.push({geo:r,part:2})}return U(e)}function Ci(){return Fr({points:[new E(0,0,0),new E(.018,.42,.012),new E(.004,.82,-.006),new E(-.012,1.14,0)],radii:[.026,.022,.018,.015],radial:4,color:e=>new N(`#d8cbba`).lerp(new N(`#f0e3d2`),e**.6)})}function wi(){let e=[],t=new E(-.012,1.14,0);for(let n=0;n<9;n++){let r=n/9*Math.PI*2+.15,i=.1+n%3*.035,a=.22+n%2*.1,o=[],s=[];for(let e=0;e<=4;e++){let c=e/4;o.push(new E(t.x+Math.cos(r)*i*c**.75+Math.sin(c*3.6+n)*.014,t.y+c*a,t.z+Math.sin(r)*i*c**.75+Math.cos(c*3.1+n)*.012)),s.push(.03*Math.sin(Math.PI*(.12+c*.78))*(1-c*.25))}e.push({geo:Pr({points:o,widths:s,side:new E(-Math.sin(r),.12,Math.cos(r)),color:e=>new N(`#7f1d22`).lerp(new N(`#d9a39a`),e**.8)})})}return U(e)}function Ti(){let e=[],t=new n(.075,7,5);t.scale(1.35,.58,1),t.translate(0,.028,0),wr(t,(e,t,n)=>new N(`#7a2e18`).lerp(new N(`#c07a4a`),T.smoothstep(t,0,.06)*.6)),e.push({geo:t,part:0});for(let t=0;t<8;t++){let n=t<4?-1:1,r=t%4,i=n*(.065+r*.012),a=.045-r*.036,o=[new E(i,.02,a),new E(i+n*.055,.012,a-.018),new E(i+n*.095,-.005,a-.048)];e.push({geo:Fr({points:o,radii:[.009,.006,.003],radial:3,color:e=>new N(`#8a3a20`).lerp(new N(`#d7a071`),e)}),part:1})}for(let t of[-1,1]){let r=[new E(t*.075,.035,.055),new E(t*.115,.045,.1),new E(t*.14,.05,.135)];e.push({geo:Fr({points:r,radii:[.013,.01,.008],radial:3,color:()=>new N(`#9a4527`)}),part:2});let i=new n(.02,5,4);i.scale(.9,.7,1.5),i.translate(t*.145,.052,.155),wr(i,new N(`#c27a51`)),e.push({geo:i,part:2})}return U(e)}function Ei(e,t,n,r){let i=new D,a=new Float32Array(e*3),o=new Float32Array(e*2),s=new Float32Array(e),c=new Float32Array(e),l=new Float32Array(e);for(let i=0;i<e;i++){let e=n[t.int(0,n.length)],u=t.next()*Math.PI*2,d=t.range(-1,1),f=Math.cbrt(t.next()),p=Math.sqrt(Math.max(0,1-d*d));a[i*3]=e.x+Math.cos(u)*p*f*e.rx,a[i*3+1]=e.y+d*f*e.ry,a[i*3+2]=e.z+Math.sin(u)*p*f*e.rz,o[i*2]=t.next(),o[i*2+1]=t.next(),s[i]=t.range(r[0],r[1]),c[i]=t.range(.15,1),l[i]=t.next()}return i.setAttribute(`position`,new M(a,3)),i.setAttribute(`aSeed`,new M(o,2)),i.setAttribute(`aSize`,new M(s,1)),i.setAttribute(`aSpeed`,new M(c,1)),i.setAttribute(`aPhase`,new M(l,1)),i}var Di=class{group=new k;shared;getHeight;rng;geometries=[];materials=[];squid=null;anglers=null;dumbo=null;lanternfish=null;krill=null;tubes=null;plumes=null;crabs=null;squidRuns=[];squidFlash={value:0};lanternUniforms;krillUniforms;lanternGeo=null;krillGeo=null;lanternCount=400;krillCount=4e3;wormCount=900;crabCount=20;accum=0;accumAngler=0;accumDumbo=0;cullDist=280;squidCull=220;wormsCull=170;tmpPos=new E;tmpTangent=new E;tmpMat=new e;tmpRoll=new e;tmpNormal=new E;tmpQuat=new P;upAxis=new E(0,1,0);static V_WRECK=new E(I.wreck.x,-I.wreck.depth,I.wreck.z);static V_VENTS=new E(I.vents.x,-I.vents.depth,I.vents.z);static V_TRENCH=new E(I.trench.x,-I.trench.depth,I.trench.z);static V_PLAIN=new E(I.plain.x,-I.plain.depth,I.plain.z);constructor(e,t){this.shared=e,this.getHeight=t,this.rng=yr(0xdee911fe),this.group.name=`DeepLife`,this.group.visible=!1}init(){this.buildSquid(),this.buildAnglers(),this.buildDumbo(),this.buildLanternfish(),this.buildKrill(),this.buildTubeWorms(),this.buildCrabs(),this.group.visible=!0}deepY(e,t,n){let r=this.getHeight(e,t),i=r<n-2?Math.max(r+3,n):n;return Math.min(-8,i)}buildSquid(){let e=H(this.shared,{vertexShader:W.squidVert,fragmentBody:W.squidFrag,side:2,uniforms:{uFlash:this.squidFlash}}),t=bi(),n=new Float32Array(12),r=new Float32Array(36),i=this.rng;for(let e=0;e<12;e++){let t=e<8,a=t?I.wreck.x:I.trench.x-30,o=t?I.wreck.z:I.trench.z-20;this.squidRuns.push({baseX:a+i.range(-40,40),baseZ:o+i.range(-40,40),rx:i.range(10,34),rz:i.range(8,26),speed:i.range(.035,.085),phase:i.next()*Math.PI*2,yBase:t?i.range(-250,-165):i.range(-470,-360),yAmp:i.range(3,11)}),n[e]=i.next()*Math.PI*2,r[e*3]=i.range(.82,1.12),r[e*3+1]=i.range(.78,1),r[e*3+2]=i.range(.7,.95)}t.setAttribute(`aPhase`,new w(n,1)),t.setAttribute(`aTint`,new w(r,3)),this.squid=zr(t,e,12,`HumboldtSquid`),this.group.add(this.squid),this.materials.push(e),this.geometries.push(t),this.updateSquid(0)}buildAnglers(){let e=H(this.shared,{vertexShader:W.anglerVert,fragmentBody:W.anglerFrag,side:2}),t=xi(),n=new Float32Array([.7,3.9]),r=new Float32Array([1,1,1,.9,.86,.9]);t.setAttribute(`aPhase`,new w(n,1)),t.setAttribute(`aTint`,new w(r,3)),this.anglers=zr(t,e,2,`Anglerfish`),this.group.add(this.anglers),this.materials.push(e),this.geometries.push(t),this.updateAnglers(0)}buildDumbo(){let e=H(this.shared,{vertexShader:W.dumboVert,fragmentBody:W.dumboFrag,side:2}),t=Si();t.setAttribute(`aTint`,new w(new Float32Array([1,.94,.9]),3)),this.dumbo=zr(t,e,1,`DumboOctopus`),this.group.add(this.dumbo),this.materials.push(e),this.geometries.push(t),this.updateDumbo(0)}buildLanternfish(){let e=Ei(400,this.rng,[{x:I.wreck.x+15,y:-235,z:I.wreck.z+20,rx:55,ry:30,rz:45},{x:I.plain.x-30,y:-300,z:I.plain.z-40,rx:70,ry:42,rz:60},{x:I.trench.x-60,y:-430,z:I.trench.z-40,rx:45,ry:38,rz:45}],[1.1,2.6]);this.lanternUniforms={uSize:{value:1},uPixelScale:{value:1},uDrift:{value:.4},uBlink:{value:.9},uColor:{value:new N(`#2f8f9e`)},uCore:{value:new N(`#aef4ef`)},uGlow:{value:3.2}};let t=H(this.shared,{vertexShader:W.deepPointsVert,fragmentBody:W.deepPointsFrag,uniforms:this.lanternUniforms,transparent:!0,depthWrite:!1,blending:2});this.lanternfish=new ke(e,t),this.lanternfish.name=`Lanternfish`,this.lanternfish.frustumCulled=!1,this.lanternfish.renderOrder=7,this.group.add(this.lanternfish),this.lanternGeo=e,this.geometries.push(e),this.materials.push(t)}buildKrill(){let e=Ei(4e3,yr(4919569),[{x:I.vents.x-16,y:-404,z:I.vents.z+10,rx:22,ry:14,rz:20},{x:I.vents.x+30,y:-430,z:I.vents.z-24,rx:26,ry:18,rz:24},{x:I.trench.x-40,y:-500,z:I.trench.z-60,rx:34,ry:40,rz:30}],[.5,1.1]);this.krillUniforms={uSize:{value:1},uPixelScale:{value:1},uDrift:{value:.85},uBlink:{value:.25},uColor:{value:new N(`#c27a54`)},uCore:{value:new N(`#ffd9b0`)},uGlow:{value:1.1}};let t=H(this.shared,{vertexShader:W.deepPointsVert,fragmentBody:W.deepPointsFrag,uniforms:this.krillUniforms,transparent:!0,depthWrite:!1,blending:2});this.krill=new ke(e,t),this.krill.name=`VentKrill`,this.krill.frustumCulled=!1,this.krill.renderOrder=7,this.group.add(this.krill),this.krillGeo=e,this.geometries.push(e),this.materials.push(t)}buildTubeWorms(){let e=yr(0x70974a11),t=I.vents.x,n=I.vents.z,r=H(this.shared,{vertexShader:W.benthicVert,fragmentBody:W.benthicFrag,uniforms:{uSway:{value:0},uCausticStrength:{value:.2},uTrans:{value:.15},uRough:{value:.7}}}),i=H(this.shared,{vertexShader:W.plumeVert,fragmentBody:W.benthicFrag,uniforms:{uCausticStrength:{value:.12},uTrans:{value:.55},uRough:{value:.5}},side:2}),a=Ci(),o=wi(),s=new Float32Array(900),c=new Float32Array(2700),l=[],u=new E,d=new P,f=new E(0,1,0);for(let r=0;r<900;r++){let i=!1,a=t,o=n,p=this.getHeight(t,n);for(let r=0;r<24&&!i;r++){let r=e.next()*Math.PI*2,s=1.2+Math.sqrt(e.next())*13;a=t+Math.cos(r)*s,o=n+Math.sin(r)*s,p=this.getHeight(a,o),p<-390&&p>-470&&(i=!0)}i||(a=t+e.range(-14,14),o=n+e.range(-14,14),p=this.getHeight(a,o)),xr(this.getHeight,a,o,u,.7),d.setFromUnitVectors(f,u),l.push({x:a,y:p+.02,z:o,yaw:e.next()*Math.PI*2,s:e.range(.7,1.5),tilt:d.clone()}),s[r]=e.next()*Math.PI*2,c[r*3]=e.range(.82,1.08),c[r*3+1]=e.range(.78,1),c[r*3+2]=e.range(.76,.98)}for(let e of[a,o])e.setAttribute(`aPhase`,new w(s,1)),e.setAttribute(`aTint`,new w(c,3));this.tubes=zr(a,r,900,`RiftiaTubes`),this.plumes=zr(o,i,900,`RiftiaPlumes`),l.forEach((e,t)=>{Br(this.tubes,t,e.x,e.y,e.z,e.yaw,e.s,e.tilt),Br(this.plumes,t,e.x,e.y,e.z,e.yaw,e.s,e.tilt)}),Vr(this.tubes),Vr(this.plumes),this.group.add(this.tubes,this.plumes),this.materials.push(r,i),this.geometries.push(a,o)}buildCrabs(){let e=yr(805557),t=H(this.shared,{vertexShader:W.crabVert,fragmentBody:W.crabFrag,side:2}),n=Ti(),r=new Float32Array(20),i=new Float32Array(60),a=[],o=new E,s=new P,c=new E(0,1,0);for(let t=0;t<20;t++){let n=e.next()*Math.PI*2,l=4+Math.sqrt(e.next())*12,u=I.vents.x+Math.cos(n)*l,d=I.vents.z+Math.sin(n)*l,f=this.getHeight(u,d);xr(this.getHeight,u,d,o,.6),s.setFromUnitVectors(c,o),a.push({x:u,y:f+.01,z:d,yaw:e.next()*Math.PI*2,s:e.range(1,1.8),tilt:s.clone()}),r[t]=e.next()*Math.PI*2,i[t*3]=e.range(.7,1),i[t*3+1]=e.range(.8,1),i[t*3+2]=e.range(.8,1)}n.setAttribute(`aPhase`,new w(r,1)),n.setAttribute(`aTint`,new w(i,3)),this.crabs=zr(n,t,20,`VentCrabs`),a.forEach((e,t)=>Br(this.crabs,t,e.x,e.y,e.z,e.yaw,e.s,e.tilt)),Vr(this.crabs),this.group.add(this.crabs),this.materials.push(t),this.geometries.push(n)}update(e,t,n,r,i){let a=i,o=n.position,s=Math.hypot(o.x-I.wreck.x,o.z-I.wreck.z),c=Math.hypot(o.x-I.vents.x,o.z-I.vents.z),l=Math.hypot(o.x-I.trench.x,o.z-I.trench.z),u=Math.hypot(o.x-I.plain.x,o.z-I.plain.z);this.cullDist=Math.min(340,Math.max(140,a.lifeDistance*2)),this.squidCull=Math.min(240,Math.max(90,a.lifeDistance*1.4)),this.wormsCull=Math.min(190,Math.max(80,a.lifeDistance*1.2));let d=Math.min(s,c,l,u);if(this.group.visible=d<this.cullDist,!this.group.visible)return;if(this.squid&&(this.squid.visible=s<this.squidCull||l<this.squidCull),this.accum+=t,this.accum>=.08&&(this.accum=0,this.updateSquid(e)),this.squidFlash){let e=r?r.position:o,t=Math.hypot(e.x-I.wreck.x,e.z-I.wreck.z);this.squidFlash.value=T.clamp(1-t/45,0,1)*.85}this.anglers&&(this.anglers.visible=c<200||l<200),this.accumAngler+=t,this.accumAngler>=.15&&(this.accumAngler=0,this.updateAnglers(e)),this.dumbo&&(this.dumbo.visible=l<150||c<160),this.accumDumbo+=t,this.accumDumbo>=.1&&(this.accumDumbo=0,this.updateDumbo(e)),this.lanternfish&&this.lanternGeo&&(this.lanternfish.visible=s<260||u<280||l<280,this.lanternUniforms.uPixelScale.value=a.pixelRatio*a.renderScale,this.lanternGeo.setDrawRange(0,this.lanternCount)),this.krill&&this.krillGeo&&(this.krill.visible=c<250||l<260,this.krillUniforms.uPixelScale.value=a.pixelRatio*a.renderScale,this.krillGeo.setDrawRange(0,this.krillCount));let f=c<this.wormsCull||l<this.wormsCull;this.tubes&&(this.tubes.visible=f),this.plumes&&(this.plumes.visible=f),this.crabs&&(this.crabs.visible=c<140)}updateSquid(e){if(this.squid){for(let t=0;t<this.squidRuns.length;t++){let n=this.squidRuns[t],r=e*n.speed+n.phase,i=n.baseX+Math.cos(r)*n.rx,a=n.baseZ+Math.sin(r*.83+.5)*n.rz,o=n.yBase+Math.sin(r*.57+1.2)*n.yAmp,s=this.deepY(i,a,o);this.tmpPos.set(i,s,a);let c=-Math.sin(r)*n.rx*n.speed,l=Math.cos(r*.83+.5)*n.rz*.83*n.speed,u=Math.cos(r*.57+1.2)*n.yAmp*.57*n.speed;this.tmpTangent.set(c,u,l),Hr(this.tmpPos,this.tmpTangent,this.tmpMat,1);let d=Math.sin(r*.9+t)*.22;this.tmpRoll.makeRotationZ(d),this.tmpMat.multiply(this.tmpRoll),this.squid.setMatrixAt(t,this.tmpMat)}this.squid.instanceMatrix.needsUpdate=!0}}updateAnglers(e){if(this.anglers){for(let t=0;t<2;t++){let n=t===0?I.vents.x-24:I.trench.x-55,r=t===0?I.vents.z+18:I.trench.z-45,i=t===0?.055:.039,a=e*i+t*2.2,o=n+Math.cos(a)*(t===0?7:11),s=r+Math.sin(a*.8)*(t===0?5:9),c=t===0?-402+Math.sin(a*.5)*1.2:-560+Math.sin(a*.37)*1.8,l=this.deepY(o,s,c);this.tmpPos.set(o,l,s);let u=-Math.sin(a)*(t===0?7:11)*i,d=Math.cos(a*.8)*(t===0?5:9)*.8*i;this.tmpTangent.set(u,0,d),Hr(this.tmpPos,this.tmpTangent,this.tmpMat,t===0?1:.85),this.anglers.setMatrixAt(t,this.tmpMat)}this.anglers.instanceMatrix.needsUpdate=!0}}updateDumbo(e){if(!this.dumbo)return;let t=e*.045,n=I.trench.x-70+Math.cos(t)*9,r=I.trench.z-55+Math.sin(t*.8)*7,i=this.deepY(n,r,-455+Math.sin(t*.63)*2.4);this.tmpPos.set(n,i,r),this.tmpTangent.set(-Math.sin(t)*9*.045,0,Math.cos(t*.8)*7*.8*.045),Hr(this.tmpPos,this.tmpTangent,this.tmpMat,2),this.dumbo.setMatrixAt(0,this.tmpMat),this.dumbo.instanceMatrix.needsUpdate=!0}setQuality(e){let t=e.tier===`cinematic`?1:e.tier===`high`?.95:e.tier===`balanced`?.65:.42;this.squid&&(this.squid.count=Math.max(4,Math.round(12*t))),this.anglers&&(this.anglers.count=e.tier===`battery`?1:2),this.tubes&&(this.tubes.count=Math.max(280,Math.round(900*t))),this.plumes&&(this.plumes.count=Math.max(280,Math.round(900*t))),this.wormCount=this.tubes?this.tubes.count:900,this.crabCount=Math.max(8,Math.round(20*t)),this.crabs&&(this.crabs.count=this.crabCount),this.lanternGeo&&(this.lanternCount=Math.min(400,Math.max(120,Math.round(e.maxParticles*.017))),this.lanternGeo.setDrawRange(0,this.lanternCount)),this.krillGeo&&(this.krillCount=Math.min(4e3,Math.max(800,Math.round(e.maxParticles*.17))),this.krillGeo.setDrawRange(0,this.krillCount))}get counts(){return{squid:this.squid?.count??0,anglers:this.anglers?.count??0,dumbo:this.dumbo?.count??0,lanternfish:this.lanternCount,krill:this.krillCount,worms:this.wormCount,crabs:this.crabCount}}dispose(){for(let e of this.geometries)e.dispose();for(let e of this.materials)e.dispose();this.geometries.length=0,this.materials.length=0,this.group.clear()}},Oi=11e3,ki=2600,Ai=900,ji=500;function Mi(e,t,n){let r=new D,i=new Float32Array(e*3),a=new Float32Array(e*2),o=new Float32Array(e),s=new Float32Array(e);for(let r=0;r<e;r++)i[r*3]=t.range(-n.x,n.x),i[r*3+1]=t.range(-n.y,n.y),i[r*3+2]=t.range(-n.z,n.z),a[r*2]=t.next(),a[r*2+1]=t.next(),o[r]=t.range(.18,.62),s[r]=t.range(.25,1.6);return r.setAttribute(`position`,new M(i,3)),r.setAttribute(`aSeed`,new M(a,2)),r.setAttribute(`aSize`,new M(o,1)),r.setAttribute(`aSpeed`,new M(s,1)),r}var Ni=class{group=new k;shared;rng;snow=null;motes=null;bloom=null;wake=null;snowMat=null;moteMat=null;bloomMat=null;wakeMat=null;snowGeo=null;moteGeo=null;bloomGeo=null;wakeGeo=null;snowUniforms;moteUniforms;bloomUniforms;wakeUniforms;snowCount=Oi;moteCount=ki;bloomCount=Ai;wakeCount=ji;cursor=0;emitAccum=0;zones=[];nearestZone=null;tmpPos=new E;tmpRight=new E;tmpUp=new E(0,1,0);wakeBirth=null;wakeVel=null;wakeSeed=null;wakeSize=null;wakePosAttr=null;wakeBirthAttr=null;wakeVelAttr=null;wakeSeedAttr=null;wakeSizeAttr=null;constructor(e){this.shared=e,this.rng=yr(94433546),this.group.name=`Particles`,this.group.visible=!1,this.buildZones()}buildZones(){this.zones=[{center:new E(I.kelp.x,-22,I.kelp.z),radius:34},{center:new E(I.reef.x,-38,I.reef.z),radius:34},{center:new E(I.wreck.x,-190,I.wreck.z),radius:40},{center:new E(I.trench.x,-540,I.trench.z),radius:52}]}init(){this.snowGeo=Mi(Oi,this.rng,new E(20,12,20)),this.snowUniforms={uCenter:{value:new E},uBox:{value:new E(20,12,20)},uFall:{value:.16},uSize:{value:1},uPixelScale:{value:1},uBrightness:{value:.55},uDensity:{value:.6},uColor:{value:new N(`#b7c9c4`)},uGlow:{value:.06}},this.snowMat=H(this.shared,{vertexShader:W.snowVert,fragmentBody:W.snowFrag,uniforms:this.snowUniforms,transparent:!0,depthWrite:!1,blending:1}),this.snow=new ke(this.snowGeo,this.snowMat),this.snow.name=`MarineSnow`,this.snow.frustumCulled=!1,this.snow.renderOrder=7,this.moteGeo=Mi(ki,this.rng,new E(5.5,4.2,5.5)),this.moteUniforms={uCenter:{value:new E},uBox:{value:new E(5.5,4.2,5.5)},uFall:{value:.07},uSize:{value:.55},uPixelScale:{value:1},uBrightness:{value:.8},uDensity:{value:1},uColor:{value:new N(`#d9d3b7`)},uGlow:{value:.2}},this.moteMat=H(this.shared,{vertexShader:W.snowVert,fragmentBody:W.snowFrag,uniforms:this.moteUniforms,transparent:!0,depthWrite:!1,blending:1}),this.motes=new ke(this.moteGeo,this.moteMat),this.motes.name=`HullMotes`,this.motes.frustumCulled=!1,this.motes.renderOrder=8,this.bloomGeo=Mi(Ai,this.rng,new E(10,7,10)),this.bloomUniforms={uCenter:{value:new E},uBox:{value:new E(10,7,10)},uFall:{value:.02},uSize:{value:.4},uPixelScale:{value:1},uBrightness:{value:1.1},uDensity:{value:1},uColor:{value:new N(`#3fe0b0`)},uGlow:{value:1.4}},this.bloomMat=H(this.shared,{vertexShader:W.snowVert,fragmentBody:W.snowFrag,uniforms:this.bloomUniforms,transparent:!0,depthWrite:!1,blending:2}),this.bloom=new ke(this.bloomGeo,this.bloomMat),this.bloom.name=`PlanktonBloom`,this.bloom.frustumCulled=!1,this.bloom.renderOrder=9,this.bloom.visible=!1;let e=new Float32Array(ji*3);this.wakeBirth=new Float32Array(ji),this.wakeVel=new Float32Array(ji*3),this.wakeSeed=new Float32Array(ji),this.wakeSize=new Float32Array(ji),this.wakeBirth.fill(-100),this.wakeGeo=new D,this.wakePosAttr=new M(e,3),this.wakeBirthAttr=new M(this.wakeBirth,1),this.wakeVelAttr=new M(this.wakeVel,3),this.wakeSeedAttr=new M(this.wakeSeed,1),this.wakeSizeAttr=new M(this.wakeSize,1);for(let e of[this.wakePosAttr,this.wakeBirthAttr,this.wakeVelAttr,this.wakeSeedAttr,this.wakeSizeAttr])e.setUsage(a);this.wakeGeo.setAttribute(`position`,this.wakePosAttr),this.wakeGeo.setAttribute(`aBirth`,this.wakeBirthAttr),this.wakeGeo.setAttribute(`aVel`,this.wakeVelAttr),this.wakeGeo.setAttribute(`aSeed`,this.wakeSeedAttr),this.wakeGeo.setAttribute(`aSize`,this.wakeSizeAttr),this.wakeUniforms={uPixelScale:{value:1},uLife:{value:6},uSize:{value:1}},this.wakeMat=H(this.shared,{vertexShader:W.wakeVert,fragmentBody:W.wakeFrag,uniforms:this.wakeUniforms,transparent:!0,depthWrite:!1,blending:2}),this.wake=new ke(this.wakeGeo,this.wakeMat),this.wake.name=`BioluminescentWake`,this.wake.frustumCulled=!1,this.wake.renderOrder=10,this.wake.visible=!1,this.group.add(this.snow,this.motes,this.bloom,this.wake),this.group.visible=!0}update(e,t,n,r,i,a,o){let s=a.pixelRatio*a.renderScale;if(this.group.visible=i,!i)return;let c=this.snowUniforms;c.uPixelScale.value=s,c.uCenter.value.copy(n.position),c.uDensity.value=.18+.35*T.smoothstep(o,0,110),this.snow&&this.snowGeo&&(this.snow.visible=!0);let l=this.moteUniforms;l.uPixelScale.value=s,l.uCenter.value.copy(r.position),this.motes&&(this.motes.visible=n.position.distanceTo(r.position)<34),this.nearestZone=null;let u=1/0;for(let e of this.zones){let t=e.center.distanceTo(r.position);t<e.radius&&t<u&&(u=t,this.nearestZone=e)}let d=!!this.nearestZone&&o>105;this.bloom&&(this.bloom.visible=d,d&&this.nearestZone&&(this.bloomUniforms.uCenter.value.copy(r.position),this.bloomUniforms.uPixelScale.value=s)),this.updateWake(e,t,r,n,a)}updateWake(e,t,n,r,i){if(!this.wake||!this.wakeGeo||!this.wakeBirth||!this.wakeVel||!this.wakeSeed||!this.wakeSize)return;let a=n.depth>120&&n.speedKnots>.7;if(this.wake.visible=a||this.wake.visible,!a){let t=0;for(let n=0;n<this.wakeCount;n++)e-this.wakeBirth[n]<6&&t++;t===0&&(this.wake.visible=!1)}if(this.wakeUniforms.uPixelScale.value=i.pixelRatio*i.renderScale,!a)return;let o=18+Math.min(60,n.speedKnots*18);this.emitAccum+=t*o;let s=0,c=n.forward;this.tmpRight.crossVectors(c,this.tmpUp).normalize();let l=this.tmpRight;for(;this.emitAccum>=1&&s<10;){--this.emitAccum,s++;let t=this.cursor;this.cursor=(this.cursor+1)%this.wakeCount;let r=this.rng.range(4,31);this.tmpPos.copy(n.position).addScaledVector(c,-r),this.tmpPos.addScaledVector(l,this.rng.range(-2.6,2.6)),this.tmpPos.y+=this.rng.range(-1.9,1.9),this.wakeBirth[t]=e,this.wakeVel[t*3]=this.rng.range(-.1,.1)-c.x*this.rng.range(0,.45),this.wakeVel[t*3+1]=this.rng.range(.02,.22),this.wakeVel[t*3+2]=this.rng.range(-.1,.1)-c.z*this.rng.range(0,.45),this.wakeSeed[t]=this.rng.next(),this.wakeSize[t]=this.rng.range(.7,2);let i=this.wakePosAttr.array;i[t*3]=this.tmpPos.x,i[t*3+1]=this.tmpPos.y,i[t*3+2]=this.tmpPos.z}s>0&&(this.wakePosAttr.needsUpdate=!0,this.wakeBirthAttr.needsUpdate=!0,this.wakeVelAttr.needsUpdate=!0,this.wakeSeedAttr.needsUpdate=!0,this.wakeSizeAttr.needsUpdate=!0,this.wakeGeo.setDrawRange(0,this.wakeCount)),this.wake.visible=!0}setQuality(e){let t=(e,t)=>Math.min(e,t),n=e.tier;this.snowCount=t(Oi,n===`cinematic`?24e3:n===`high`?21600:n===`balanced`?14400:8100),this.snowCount=Math.min(this.snowCount,Math.max(2e3,Math.round(e.maxParticles*.9))),this.moteCount=Math.min(ki,Math.max(600,Math.round(e.maxParticles*.12))),this.bloomCount=n===`cinematic`||n===`high`?900:n===`balanced`?600:320,this.wakeCount=n===`cinematic`||n===`high`?500:n===`balanced`?340:220,this.snowGeo?.setDrawRange(0,this.snowCount),this.moteGeo?.setDrawRange(0,this.moteCount),this.bloomGeo?.setDrawRange(0,this.bloomCount),this.wakeGeo?.setDrawRange(0,this.wakeCount),this.cursor>=this.wakeCount&&(this.cursor=0)}dispose(){this.snowGeo?.dispose(),this.moteGeo?.dispose(),this.bloomGeo?.dispose(),this.wakeGeo?.dispose(),this.snowMat?.dispose(),this.moteMat?.dispose(),this.bloomMat?.dispose(),this.wakeMat?.dispose(),this.group.clear()}},Pi=class{group=new k;anchors=[];shared=null;getHeight=null;kelp=null;sardines=null;reef=null;jellies=null;whales=null;deep=null;snow=null;ready=!1;lastTier=null;lastParticles=-1;lastLifeDistance=-1;constructor(){this.group.name=`Life`,this.group.visible=!1}init(e){this.getHeight=e.getHeight,this.shared=gr(e.uniforms);let t=e.getHeight;this.kelp=new Jr(this.shared,t),this.sardines=new $r(this.shared,t),this.reef=new ui(this.shared,t),this.jellies=new mi(this.shared,t),this.whales=new yi(this.shared,t),this.deep=new Di(this.shared,t),this.snow=new Ni(this.shared),this.kelp.init(),this.sardines.init(),this.reef.init(),this.jellies.init(),this.whales.init(),this.deep.init(),this.snow.init(),this.group.add(this.kelp.group,this.sardines.group,this.reef.group,this.jellies.group,this.whales.group,this.deep.group,this.snow.group),this.buildAnchors(),e.scene&&e.scene.add(this.group),this.group.visible=!0,this.ready=!0}buildAnchors(){let e=this.getHeight;if(!e)return;let t=(t,n,r,i,a)=>{let o=e(r,i);this.anchors.push({id:t,name:n,position:new E(r,o,i),radius:a})};t(`kelp`,`The Kelp Cathedral`,I.kelp.x,I.kelp.z,130),t(`reef`,`Coral Terrace`,I.reef.x,I.reef.z,140),t(`wreck`,`The Verglas`,I.wreck.x,I.wreck.z,90),t(`vents`,`Erebus Vent Field`,I.vents.x,I.vents.z,95),t(`trench`,`Erebus Trench`,I.trench.x,I.trench.z,150),t(`plain`,`Abyssal Plain`,I.plain.x,I.plain.z,320);let n=I.whales.x,r=I.whales.z,i=Math.min(-20,Math.max(e(n,r)+10,-I.whales.depth));this.anchors.push({id:`whales`,name:`The Choir`,position:new E(n,i,r),radius:120}),this.anchors.push({id:`spawn-channel`,name:`Kelp Bay departure`,position:new E(0,e(0,-60)+6,-60),radius:12})}anchor(e){return this.anchors.find(t=>t.id===e)}update(e){if(!this.ready)return;let{time:t,dt:n,camera:r,sub:i,underwater:a,quality:o}=e;if(this.group.visible=a,!a)return;(o.tier!==this.lastTier||o.maxParticles!==this.lastParticles||o.lifeDistance!==this.lastLifeDistance)&&this.setQuality(o);let s=Math.max(0,-r.position.y);this.kelp?.update(r,o),this.sardines?.update(t,r,o),this.reef?.update(t,n,r,o),this.jellies?.update(r,o),this.whales?.update(t,n,r,o),this.deep?.update(t,n,r,i,o),this.snow?.update(t,n,r,i,a,o,s)}setFloodlights(e){this.shared&&(this.shared.uFlood.value=T.clamp(e,0,1))}setQuality(e){this.lastTier=e.tier,this.lastParticles=e.maxParticles,this.lastLifeDistance=e.lifeDistance,this.kelp?.setQuality(e),this.sardines?.setQuality(e),this.reef?.setQuality(e),this.jellies?.setQuality(e),this.whales?.setQuality(e),this.deep?.setQuality(e),this.snow?.setQuality(e)}collectStats(){let e=0,t=0,n=0;return this.group.traverseVisible(r=>{let i=r;if(i.isMesh){let n=i.geometry,r=n.getIndex(),a=r?r.count:n.getAttribute(`position`)?.count??0,o=i.isInstancedMesh?i.count:1;e++,t+=a/3*o}let a=r;if(a.isPoints){let t=a.geometry.getAttribute(`position`),r=a.geometry.drawRange,i=Number.isFinite(r.count)?Math.min(r.count,t?t.count:0):t?t.count:0;e++,n+=i}}),{draws:e,triangles:Math.round(t),points:n}}dispose(){this.kelp?.dispose(),this.sardines?.dispose(),this.reef?.dispose(),this.jellies?.dispose(),this.whales?.dispose(),this.deep?.dispose(),this.snow?.dispose(),this.group.clear(),this.group.removeFromParent(),this.anchors.length=0,this.ready=!1}};function Fi(e){let t=new Map,n=new Map,r=e.clone();return Ii(e,r,function(e,r){t.set(r,e),n.set(e,r)}),r.traverse(function(e){if(!e.isSkinnedMesh)return;let r=e,i=t.get(e),a=i.skeleton.bones;r.skeleton=i.skeleton.clone(),r.bindMatrix.copy(i.bindMatrix),r.skeleton.bones=a.map(function(e){return n.get(e)}),r.bind(r.skeleton,r.bindMatrix)}),r}function Ii(e,t,n){n(e,t);for(let r=0;r<e.children.length;r++)Ii(e.children[r],t.children[r],n)}var Li=class extends he{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(e){return new Hi(e)}),this.register(function(e){return new Ui(e)}),this.register(function(e){return new Wi(e)}),this.register(function(e){return new $i(e)}),this.register(function(e){return new ea(e)}),this.register(function(e){return new ta(e)}),this.register(function(e){return new Ki(e)}),this.register(function(e){return new qi(e)}),this.register(function(e){return new Ji(e)}),this.register(function(e){return new Yi(e)}),this.register(function(e){return new Vi(e)}),this.register(function(e){return new Xi(e)}),this.register(function(e){return new Gi(e)}),this.register(function(e){return new Qi(e)}),this.register(function(e){return new Zi(e)}),this.register(function(e){return new zi(e)}),this.register(function(e){return new na(e,K.EXT_MESHOPT_COMPRESSION)}),this.register(function(e){return new na(e,K.KHR_MESHOPT_COMPRESSION)}),this.register(function(e){return new ra(e)})}load(e,t,n,r){let i=this,a;if(this.resourcePath!==``)a=this.resourcePath;else if(this.path!==``){let t=me.extractUrlBase(e);a=me.resolveURL(t,this.path)}else a=me.extractUrlBase(e);this.manager.itemStart(e);let o=function(t){r?r(t):console.error(t),i.manager.itemError(e),i.manager.itemEnd(e)},s=new ce(this.manager);s.setPriority(this.priority),s.setCache(this.cache),s.setPath(this.path),s.setResponseType(`arraybuffer`),s.setRequestHeader(this.requestHeader),s.setWithCredentials(this.withCredentials),s.load(e,function(n){try{i.parse(n,a,function(n){t(n),i.manager.itemEnd(e)},o)}catch(e){o(e)}},n,o)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,n,r){let i,a={},o={},s=new TextDecoder;if(typeof e==`string`)i=JSON.parse(e);else if(e instanceof ArrayBuffer){if(s.decode(new Uint8Array(e,0,4))===ia){try{a[K.KHR_BINARY_GLTF]=new sa(e)}catch(e){r&&r(e);return}i=JSON.parse(a[K.KHR_BINARY_GLTF].content)}else i=JSON.parse(s.decode(e))}else i=e;if(i.asset===void 0||i.asset.version[0]<2){r&&r(Error(`THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported.`));return}let c=new Na(i,{path:t||this.resourcePath||``,crossOrigin:this.crossOrigin,priority:this.priority,cache:this.cache,withCredentials:this.withCredentials,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});c.fileLoader.setRequestHeader(this.requestHeader);for(let e=0;e<this.pluginCallbacks.length;e++){let t=this.pluginCallbacks[e](c);t.name||console.error(`THREE.GLTFLoader: Invalid plugin found: missing name`),o[t.name]=t,a[t.name]=!0}if(i.extensionsUsed)for(let e=0;e<i.extensionsUsed.length;++e){let t=i.extensionsUsed[e],n=i.extensionsRequired||[];switch(t){case K.KHR_MATERIALS_UNLIT:a[t]=new Bi;break;case K.KHR_DRACO_MESH_COMPRESSION:a[t]=new ca(i,this.dracoLoader);break;case K.KHR_TEXTURE_TRANSFORM:a[t]=new la;break;case K.KHR_MESH_QUANTIZATION:a[t]=new ua;break;default:n.indexOf(t)>=0&&o[t]===void 0&&console.warn(`THREE.GLTFLoader: Unknown extension "`+t+`".`)}}c.setExtensions(a),c.setPlugins(o),c.parse(n,r)}parseAsync(e,t){let n=this;return new Promise(function(r,i){n.parse(e,t,r,i)})}};function Ri(){let e={};return{get:function(t){return e[t]},add:function(t,n){e[t]=n},remove:function(t){delete e[t]},removeAll:function(){e={}}}}function G(e,t,n){let r=e.json.materials[t];return r.extensions&&r.extensions[n]?r.extensions[n]:null}var K={KHR_BINARY_GLTF:`KHR_binary_glTF`,KHR_DRACO_MESH_COMPRESSION:`KHR_draco_mesh_compression`,KHR_LIGHTS_PUNCTUAL:`KHR_lights_punctual`,KHR_MATERIALS_CLEARCOAT:`KHR_materials_clearcoat`,KHR_MATERIALS_DIFFUSE_ROUGHNESS:`KHR_materials_diffuse_roughness`,KHR_MATERIALS_DISPERSION:`KHR_materials_dispersion`,KHR_MATERIALS_IOR:`KHR_materials_ior`,KHR_MATERIALS_SHEEN:`KHR_materials_sheen`,KHR_MATERIALS_SPECULAR:`KHR_materials_specular`,KHR_MATERIALS_TRANSMISSION:`KHR_materials_transmission`,KHR_MATERIALS_IRIDESCENCE:`KHR_materials_iridescence`,KHR_MATERIALS_ANISOTROPY:`KHR_materials_anisotropy`,KHR_MATERIALS_UNLIT:`KHR_materials_unlit`,KHR_MATERIALS_VOLUME:`KHR_materials_volume`,KHR_TEXTURE_BASISU:`KHR_texture_basisu`,KHR_TEXTURE_TRANSFORM:`KHR_texture_transform`,KHR_MESH_QUANTIZATION:`KHR_mesh_quantization`,KHR_MATERIALS_EMISSIVE_STRENGTH:`KHR_materials_emissive_strength`,EXT_MATERIALS_BUMP:`EXT_materials_bump`,EXT_TEXTURE_WEBP:`EXT_texture_webp`,EXT_TEXTURE_AVIF:`EXT_texture_avif`,EXT_MESHOPT_COMPRESSION:`EXT_meshopt_compression`,KHR_MESHOPT_COMPRESSION:`KHR_meshopt_compression`,EXT_MESH_GPU_INSTANCING:`EXT_mesh_gpu_instancing`},zi=class{constructor(e){this.parser=e,this.name=K.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){let e=this.parser,t=this.parser.json.nodes||[];for(let n=0,r=t.length;n<r;n++){let r=t[n];r.extensions&&r.extensions[this.name]&&r.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,r.extensions[this.name].light)}}_loadLight(e){let t=this.parser,n=`light:`+e,r=t.cache.get(n);if(r)return r;let i=t.json,a=((i.extensions&&i.extensions[this.name]||{}).lights||[])[e],o,s=new N(0xffffff);a.color!==void 0&&s.setRGB(a.color[0],a.color[1],a.color[2],v);let c=a.range===void 0?0:a.range;switch(a.type){case`directional`:o=new oe(s),o.target.position.set(0,0,-1),o.add(o.target);break;case`point`:o=new Le(s),o.distance=c;break;case`spot`:o=new Ne(s),o.distance=c,a.spot=a.spot||{},a.spot.innerConeAngle=a.spot.innerConeAngle===void 0?0:a.spot.innerConeAngle,a.spot.outerConeAngle=a.spot.outerConeAngle===void 0?Math.PI/4:a.spot.outerConeAngle,o.angle=a.spot.outerConeAngle,o.penumbra=1-a.spot.innerConeAngle/a.spot.outerConeAngle,o.target.position.set(0,0,-1),o.add(o.target);break;default:throw Error(`THREE.GLTFLoader: Unexpected light type: `+a.type)}return o.position.set(0,0,0),Ta(o,a),a.intensity!==void 0&&(o.intensity=a.intensity),o.name=t.createUniqueName(a.name||`light_`+e),r=Promise.resolve(o),t.cache.add(n,r),r}getDependency(e,t){if(e===`light`)return this._loadLight(t)}createNodeAttachment(e){let t=this,n=this.parser,r=n.json.nodes[e],i=(r.extensions&&r.extensions[this.name]||{}).light;return i===void 0?null:this._loadLight(i).then(function(e){return n._getNodeRef(t.cache,i,e)})}},Bi=class{constructor(){this.name=K.KHR_MATERIALS_UNLIT}getMaterialType(){return qe}extendParams(e,t,n){let r=[];e.color=new N(1,1,1),e.opacity=1;let i=t.pbrMetallicRoughness;if(i){if(Array.isArray(i.baseColorFactor)){let t=i.baseColorFactor;e.color.setRGB(t[0],t[1],t[2],v),e.opacity=t[3]}i.baseColorTexture!==void 0&&r.push(n.assignTexture(e,`map`,i.baseColorTexture,se))}return Promise.all(r)}},Vi=class{constructor(e){this.parser=e,this.name=K.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){let n=G(this.parser,e,this.name);return n===null||n.emissiveStrength!==void 0&&(t.emissiveIntensity=n.emissiveStrength),Promise.resolve()}},Hi=class{constructor(e){this.parser=e,this.name=K.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){return G(this.parser,e,this.name)===null?null:ze}extendMaterialParams(e,t){let n=G(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];if(n.clearcoatFactor!==void 0&&(t.clearcoat=n.clearcoatFactor),n.clearcoatTexture!==void 0&&r.push(this.parser.assignTexture(t,`clearcoatMap`,n.clearcoatTexture)),n.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=n.clearcoatRoughnessFactor),n.clearcoatRoughnessTexture!==void 0&&r.push(this.parser.assignTexture(t,`clearcoatRoughnessMap`,n.clearcoatRoughnessTexture)),n.clearcoatNormalTexture!==void 0&&(r.push(this.parser.assignTexture(t,`clearcoatNormalMap`,n.clearcoatNormalTexture)),n.clearcoatNormalTexture.scale!==void 0)){let e=n.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new i(e,e)}return Promise.all(r)}},Ui=class{constructor(e){this.parser=e,this.name=K.KHR_MATERIALS_DIFFUSE_ROUGHNESS}getMaterialType(e){return G(this.parser,e,this.name)===null?null:ze}extendMaterialParams(e,t){let n=G(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return t.diffuseRoughness=n.diffuseRoughnessFactor===void 0?0:n.diffuseRoughnessFactor,n.diffuseRoughnessTexture!==void 0&&r.push(this.parser.assignTexture(t,`diffuseRoughnessMap`,n.diffuseRoughnessTexture)),Promise.all(r)}},Wi=class{constructor(e){this.parser=e,this.name=K.KHR_MATERIALS_DISPERSION}getMaterialType(e){return G(this.parser,e,this.name)===null?null:ze}extendMaterialParams(e,t){let n=G(this.parser,e,this.name);return n===null||(t.dispersion=n.dispersion===void 0?0:n.dispersion),Promise.resolve()}},Gi=class{constructor(e){this.parser=e,this.name=K.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){return G(this.parser,e,this.name)===null?null:ze}extendMaterialParams(e,t){let n=G(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return n.iridescenceFactor!==void 0&&(t.iridescence=n.iridescenceFactor),n.iridescenceTexture!==void 0&&r.push(this.parser.assignTexture(t,`iridescenceMap`,n.iridescenceTexture)),n.iridescenceIor!==void 0&&(t.iridescenceIOR=n.iridescenceIor),n.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessMinimum=n.iridescenceThicknessMinimum),n.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessMaximum=n.iridescenceThicknessMaximum),n.iridescenceThicknessTexture!==void 0&&r.push(this.parser.assignTexture(t,`iridescenceThicknessMap`,n.iridescenceThicknessTexture)),Promise.all(r)}},Ki=class{constructor(e){this.parser=e,this.name=K.KHR_MATERIALS_SHEEN}getMaterialType(e){return G(this.parser,e,this.name)===null?null:ze}extendMaterialParams(e,t){let n=G(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];if(t.sheenColor=new N(0,0,0),t.sheenRoughness=0,t.sheen=1,n.sheenColorFactor!==void 0){let e=n.sheenColorFactor;t.sheenColor.setRGB(e[0],e[1],e[2],v)}return n.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=n.sheenRoughnessFactor),n.sheenColorTexture!==void 0&&r.push(this.parser.assignTexture(t,`sheenColorMap`,n.sheenColorTexture,se)),n.sheenRoughnessTexture!==void 0&&r.push(this.parser.assignTexture(t,`sheenRoughnessMap`,n.sheenRoughnessTexture)),Promise.all(r)}},qi=class{constructor(e){this.parser=e,this.name=K.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){return G(this.parser,e,this.name)===null?null:ze}extendMaterialParams(e,t){let n=G(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return n.transmissionFactor!==void 0&&(t.transmission=n.transmissionFactor),n.transmissionTexture!==void 0&&r.push(this.parser.assignTexture(t,`transmissionMap`,n.transmissionTexture)),Promise.all(r)}},Ji=class{constructor(e){this.parser=e,this.name=K.KHR_MATERIALS_VOLUME}getMaterialType(e){return G(this.parser,e,this.name)===null?null:ze}extendMaterialParams(e,t){let n=G(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];t.thickness=n.thicknessFactor===void 0?0:n.thicknessFactor,n.thicknessTexture!==void 0&&r.push(this.parser.assignTexture(t,`thicknessMap`,n.thicknessTexture)),t.attenuationDistance=n.attenuationDistance||1/0;let i=n.attenuationColor||[1,1,1];return t.attenuationColor=new N().setRGB(i[0],i[1],i[2],v),Promise.all(r)}},Yi=class{constructor(e){this.parser=e,this.name=K.KHR_MATERIALS_IOR}getMaterialType(e){return G(this.parser,e,this.name)===null?null:ze}extendMaterialParams(e,t){let n=G(this.parser,e,this.name);return n===null||(t.ior=n.ior===void 0?1.5:n.ior,t.ior===0&&(t.ior=1e3)),Promise.resolve()}},Xi=class{constructor(e){this.parser=e,this.name=K.KHR_MATERIALS_SPECULAR}getMaterialType(e){return G(this.parser,e,this.name)===null?null:ze}extendMaterialParams(e,t){let n=G(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];t.specularIntensity=n.specularFactor===void 0?1:n.specularFactor,n.specularTexture!==void 0&&r.push(this.parser.assignTexture(t,`specularIntensityMap`,n.specularTexture));let i=n.specularColorFactor||[1,1,1];return t.specularColor=new N().setRGB(i[0],i[1],i[2],v),n.specularColorTexture!==void 0&&r.push(this.parser.assignTexture(t,`specularColorMap`,n.specularColorTexture,se)),Promise.all(r)}},Zi=class{constructor(e){this.parser=e,this.name=K.EXT_MATERIALS_BUMP}getMaterialType(e){return G(this.parser,e,this.name)===null?null:ze}extendMaterialParams(e,t){let n=G(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return t.bumpScale=n.bumpFactor===void 0?1:n.bumpFactor,n.bumpTexture!==void 0&&r.push(this.parser.assignTexture(t,`bumpMap`,n.bumpTexture)),Promise.all(r)}},Qi=class{constructor(e){this.parser=e,this.name=K.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){return G(this.parser,e,this.name)===null?null:ze}extendMaterialParams(e,t){let n=G(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return n.anisotropyStrength!==void 0&&(t.anisotropy=n.anisotropyStrength),n.anisotropyRotation!==void 0&&(t.anisotropyRotation=n.anisotropyRotation),n.anisotropyTexture!==void 0&&r.push(this.parser.assignTexture(t,`anisotropyMap`,n.anisotropyTexture)),Promise.all(r)}},$i=class{constructor(e){this.parser=e,this.name=K.KHR_TEXTURE_BASISU}loadTexture(e){let t=this.parser,n=t.json,r=n.textures[e];if(!r.extensions||!r.extensions[this.name])return null;let i=r.extensions[this.name],a=t.options.ktx2Loader;if(!a){if(n.extensionsRequired&&n.extensionsRequired.indexOf(this.name)>=0)throw Error(`THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures`);return null}return t.loadTextureImage(e,i.source,a)}},ea=class{constructor(e){this.parser=e,this.name=K.EXT_TEXTURE_WEBP}loadTexture(e){let t=this.name,n=this.parser,r=n.json,i=r.textures[e];if(!i.extensions||!i.extensions[t])return null;let a=i.extensions[t],o=r.images[a.source],s=n.textureLoader;if(o.uri){let e=n.options.manager.getHandler(o.uri);e!==null&&(s=e)}return n.loadTextureImage(e,a.source,s)}},ta=class{constructor(e){this.parser=e,this.name=K.EXT_TEXTURE_AVIF}loadTexture(e){let t=this.name,n=this.parser,r=n.json,i=r.textures[e];if(!i.extensions||!i.extensions[t])return null;let a=i.extensions[t],o=r.images[a.source],s=n.textureLoader;if(o.uri){let e=n.options.manager.getHandler(o.uri);e!==null&&(s=e)}return n.loadTextureImage(e,a.source,s)}},na=class{constructor(e,t){this.name=t,this.parser=e}loadBufferView(e){let t=this.parser.json,n=t.bufferViews[e];if(n.extensions&&n.extensions[this.name]){let e=n.extensions[this.name],r=this.parser.getDependency(`buffer`,e.buffer),i=this.parser.options.meshoptDecoder;if(!i||!i.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw Error(`THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files`);return null}return r.then(function(t){let n=e.byteOffset||0,r=e.byteLength||0,a=e.count,o=e.byteStride,s=new Uint8Array(t,n,r);return i.decodeGltfBufferAsync?i.decodeGltfBufferAsync(a,o,s,e.mode,e.filter).then(function(e){return e.buffer}):i.ready.then(function(){let t=new ArrayBuffer(a*o);return i.decodeGltfBuffer(new Uint8Array(t),a,o,s,e.mode,e.filter),t})})}return null}},ra=class{constructor(e){this.name=K.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(t){let n=this.parser.json,r=n.nodes[t];if(!r.extensions||!r.extensions[this.name]||r.mesh===void 0)return null;let i=n.meshes[r.mesh];for(let e of i.primitives)if(e.mode!==ma.TRIANGLES&&e.mode!==ma.TRIANGLE_STRIP&&e.mode!==ma.TRIANGLE_FAN&&e.mode!==void 0)return null;let a=r.extensions[this.name].attributes,o=[],s={};for(let e in a)o.push(this.parser.getDependency(`accessor`,a[e]).then(t=>(s[e]=t,s[e])));return o.length<1?null:(o.push(this.parser.createNodeMesh(t)),Promise.all(o).then(t=>{let n=t.pop(),r=n.isGroup?n.children:[n],i=t[0].count,a=[];for(let t of r){let n=new e,r=new E,o=new P,c=new E(1,1,1),l=new d(t.geometry,t.material,i);for(let e=0;e<i;e++)s.TRANSLATION&&r.fromBufferAttribute(s.TRANSLATION,e),s.ROTATION&&o.fromBufferAttribute(s.ROTATION,e),s.SCALE&&c.fromBufferAttribute(s.SCALE,e),l.setMatrixAt(e,n.compose(r,o,c));let u=null;for(let e in s)if(e===`_COLOR_0`){let t=s[e];l.instanceColor=new w(t.array,t.itemSize,t.normalized)}else if(e!==`TRANSLATION`&&e!==`ROTATION`&&e!==`SCALE`){if(u===null){let e=l.geometry;u=new D,u.name=e.name;for(let t in e.attributes)u.setAttribute(t,e.attributes[t]);for(let t in e.morphAttributes)u.morphAttributes[t]=e.morphAttributes[t];e.index!==null&&u.setIndex(e.index),u.morphTargetsRelative=e.morphTargetsRelative;for(let t of e.groups)u.addGroup(t.start,t.count,t.materialIndex);e.boundingBox!==null&&(u.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(u.boundingSphere=e.boundingSphere.clone()),u.drawRange.start=e.drawRange.start,u.drawRange.count=e.drawRange.count,u.userData=Object.assign({},e.userData),l.geometry=u}let t=s[e];u.setAttribute(e,new w(t.array,t.itemSize,t.normalized))}Fe.prototype.copy.call(l,t),this.parser.assignFinalMaterial(l),a.push(l)}return n.isGroup?(n.clear(),n.add(...a),n):a[0]}))}},ia=`glTF`,aa=12,oa={JSON:0x4e4f534a,BIN:5130562},sa=class{constructor(e){this.name=K.KHR_BINARY_GLTF,this.content=null,this.body=null;let t=new DataView(e,0,aa),n=new TextDecoder;if(this.header={magic:n.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==ia)throw Error(`THREE.GLTFLoader: Unsupported glTF-Binary header.`);if(this.header.version<2)throw Error(`THREE.GLTFLoader: Legacy binary file detected.`);let r=this.header.length-aa,i=new DataView(e,aa),a=0;for(;a<r;){let t=i.getUint32(a,!0);a+=4;let r=i.getUint32(a,!0);if(a+=4,r===oa.JSON){let r=new Uint8Array(e,aa+a,t);this.content=n.decode(r)}else if(r===oa.BIN){let n=aa+a;this.body=e.slice(n,n+t)}a+=t}if(this.content===null)throw Error(`THREE.GLTFLoader: JSON content not found.`)}},ca=class{constructor(e,t){if(!t)throw Error(`THREE.GLTFLoader: No DRACOLoader instance provided.`);this.name=K.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){let n=this.json,r=this.dracoLoader,i=e.extensions[this.name].bufferView,a=e.extensions[this.name].attributes,o={},s={},c={};for(let e in a){let t=ya[e]||e.toLowerCase();o[t]=a[e]}for(let t in e.attributes){let r=ya[t]||t.toLowerCase();if(a[t]!==void 0){let i=n.accessors[e.attributes[t]];c[r]=ha[i.componentType].name,s[r]=i.normalized===!0}}return t.getDependency(`bufferView`,i).then(function(e){return new Promise(function(t,n){r.decodeDracoFile(e,function(e){for(let t in e.attributes){let n=e.attributes[t],r=s[t];r!==void 0&&(n.normalized=r)}t(e)},o,c,v,n)})})}},la=class{constructor(){this.name=K.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){if((t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0)return e;if(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),t.rotation!==void 0){let t=Math.cos(e.rotation),n=Math.sin(e.rotation);e.matrix.set(e.repeat.x*t,e.repeat.y*n,e.offset.x,-e.repeat.x*n,e.repeat.y*t,e.offset.y,0,0,1),e.matrixAutoUpdate=!1}return e.needsUpdate=!0,e}},ua=class{constructor(){this.name=K.KHR_MESH_QUANTIZATION}},da=class extends ie{constructor(e,t,n,r){super(e,t,n,r)}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r*3+r;for(let e=0;e!==r;e++)t[e]=n[i+e];return t}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=o*2,c=o*3,l=r-t,u=(n-t)/l,d=u*u,f=d*u,p=e*c,m=p-c,h=-2*f+3*d,g=f-d,_=1-h,v=g-d+u;for(let e=0;e!==o;e++){let t=a[m+e+o],n=a[m+e+s]*l,r=a[p+e+o],c=a[p+e]*l;i[e]=_*t+v*n+h*r+g*c}return i}},fa=new P,pa=class extends da{interpolate_(e,t,n,r){let i=super.interpolate_(e,t,n,r);return fa.fromArray(i).normalize().toArray(i),i}},ma={FLOAT:5126,FLOAT_MAT3:35675,FLOAT_MAT4:35676,FLOAT_VEC2:35664,FLOAT_VEC3:35665,FLOAT_VEC4:35666,LINEAR:9729,REPEAT:10497,SAMPLER_2D:35678,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123},ha={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},ga={9728:ye,9729:p,9984:Ge,9985:He,9986:Ve,9987:y},_a={33071:Ee,33648:je,10497:xe},va={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},ya={POSITION:`position`,NORMAL:`normal`,TANGENT:`tangent`,TEXCOORD_0:`uv`,TEXCOORD_1:`uv1`,TEXCOORD_2:`uv2`,TEXCOORD_3:`uv3`,COLOR_0:`color`,WEIGHTS_0:`skinWeight`,JOINTS_0:`skinIndex`},ba={scale:`scale`,translation:`position`,rotation:`quaternion`,weights:`morphTargetInfluences`},xa={CUBICSPLINE:void 0,LINEAR:r,STEP:et},Sa={OPAQUE:`OPAQUE`,MASK:`MASK`,BLEND:`BLEND`};function Ca(e){return e.DefaultMaterial===void 0&&(e.DefaultMaterial=new j({color:0xffffff,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:0})),e.DefaultMaterial}function wa(e,t,n){for(let r in n.extensions)e[r]===void 0&&(t.userData.gltfExtensions=t.userData.gltfExtensions||{},t.userData.gltfExtensions[r]=n.extensions[r])}function Ta(e,t){t.extras!==void 0&&(typeof t.extras==`object`?Object.assign(e.userData,t.extras):console.warn(`THREE.GLTFLoader: Ignoring primitive type .extras, `+t.extras))}function Ea(e,t,n){let r=!1,i=!1,a=!1;for(let e=0,n=t.length;e<n;e++){let n=t[e];if(n.POSITION!==void 0&&(r=!0),n.NORMAL!==void 0&&(i=!0),n.COLOR_0!==void 0&&(a=!0),r&&i&&a)break}if(!r&&!i&&!a)return Promise.resolve(e);let o=[],s=[],c=[];for(let l=0,u=t.length;l<u;l++){let u=t[l];if(r){let t=u.POSITION===void 0?e.attributes.position:n.getDependency(`accessor`,u.POSITION);o.push(t)}if(i){let t=u.NORMAL===void 0?e.attributes.normal:n.getDependency(`accessor`,u.NORMAL);s.push(t)}if(a){let t=u.COLOR_0===void 0?e.attributes.color:n.getDependency(`accessor`,u.COLOR_0);c.push(t)}}return Promise.all([Promise.all(o),Promise.all(s),Promise.all(c)]).then(function(t){let n=t[0],o=t[1],s=t[2];return r&&(e.morphAttributes.position=n),i&&(e.morphAttributes.normal=o),a&&(e.morphAttributes.color=s),e.morphTargetsRelative=!0,e})}function Da(e,t){if(e.updateMorphTargets(),t.weights!==void 0)for(let n=0,r=t.weights.length;n<r;n++)e.morphTargetInfluences[n]=t.weights[n];if(t.extras&&Array.isArray(t.extras.targetNames)){let n=t.extras.targetNames;if(e.morphTargetInfluences.length===n.length){e.morphTargetDictionary={};for(let t=0,r=n.length;t<r;t++)e.morphTargetDictionary[n[t]]=t}else console.warn(`THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.`)}}function Oa(e){let t,n=e.extensions&&e.extensions[K.KHR_DRACO_MESH_COMPRESSION];if(t=n?`draco:`+n.bufferView+`:`+n.indices+`:`+ka(n.attributes):e.indices+`:`+ka(e.attributes)+`:`+e.mode,e.targets!==void 0)for(let n=0,r=e.targets.length;n<r;n++)t+=`:`+ka(e.targets[n]);return t}function ka(e){let t=``,n=Object.keys(e).sort();for(let r=0,i=n.length;r<i;r++)t+=n[r]+`:`+e[n[r]]+`;`;return t}function Aa(e){switch(e){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw Error(`THREE.GLTFLoader: Unsupported normalized accessor component type.`)}}function ja(e){return e.search(/\.jpe?g($|\?)/i)>0||e.search(/^data\:image\/jpeg/)===0?`image/jpeg`:e.search(/\.webp($|\?)/i)>0||e.search(/^data\:image\/webp/)===0?`image/webp`:e.search(/\.ktx2($|\?)/i)>0||e.search(/^data\:image\/ktx2/)===0?`image/ktx2`:`image/png`}var Ma=new e,Na=class{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new Ri,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let n=!1,r=-1,i=!1,a=-1;if(typeof navigator<`u`&&navigator.userAgent!==void 0){let e=navigator.userAgent;n=/^((?!chrome|android).)*safari/i.test(e)===!0;let t=e.match(/Version\/(\d+)/);r=n&&t?parseInt(t[1],10):-1,i=e.indexOf(`Firefox`)>-1,a=i?e.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>`u`||n&&r<17||i&&a<98?(this.textureLoader=new re(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)):(this.textureLoader=new C(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setWithCredentials(this.options.withCredentials),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new ce(this.options.manager),this.fileLoader.setPriority(this.options.priority),this.fileLoader.setCache(this.options.cache),this.fileLoader.setResponseType(`arraybuffer`),(this.options.withCredentials||this.options.crossOrigin===`use-credentials`)&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){let n=this,r=this.json,i=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(e){return e._markDefs&&e._markDefs()}),Promise.all(this._invokeAll(function(e){return e.beforeRoot&&e.beforeRoot()})).then(function(){return Promise.all([n.getDependencies(`scene`),n.getDependencies(`animation`),n.getDependencies(`camera`)])}).then(function(t){let a={scene:t[0][r.scene||0],scenes:t[0],animations:t[1],cameras:t[2],asset:r.asset,parser:n,userData:{}};return wa(i,a,r),Ta(a,r),Promise.all(n._invokeAll(function(e){return e.afterRoot&&e.afterRoot(a)})).then(function(){for(let e of a.scenes)e.updateMatrixWorld();e(a)})}).catch(t)}_markDefs(){let e=this.json.nodes||[],t=this.json.skins||[],n=this.json.meshes||[];for(let n=0,r=t.length;n<r;n++){let r=t[n].joints;for(let t=0,n=r.length;t<n;t++)e[r[t]].isBone=!0}for(let t=0,r=e.length;t<r;t++){let r=e[t];r.mesh!==void 0&&(this._addNodeRef(this.meshCache,r.mesh),r.skin!==void 0&&(n[r.mesh].isSkinnedMesh=!0)),r.camera!==void 0&&this._addNodeRef(this.cameraCache,r.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,n){if(e.refs[t]<=1)return n;let r=n.clone(),i=(e,t)=>{let n=this.associations.get(e);n!=null&&this.associations.set(t,n);for(let[n,r]of e.children.entries())i(r,t.children[n])};return i(n,r),r.name+=`_instance_`+e.uses[t]++,r}_invokeOne(e){let t=Object.values(this.plugins);t.push(this);for(let n=0;n<t.length;n++){let r=e(t[n]);if(r)return r}return null}_invokeAll(e){let t=Object.values(this.plugins);t.unshift(this);let n=[];for(let r=0;r<t.length;r++){let i=e(t[r]);i&&n.push(i)}return n}getDependency(e,t){let n=e+`:`+t,r=this.cache.get(n);if(!r){switch(e){case`scene`:r=this.loadScene(t);break;case`node`:r=this._invokeOne(function(e){return e.loadNode&&e.loadNode(t)});break;case`mesh`:r=this._invokeOne(function(e){return e.loadMesh&&e.loadMesh(t)});break;case`accessor`:r=this.loadAccessor(t);break;case`bufferView`:r=this._invokeOne(function(e){return e.loadBufferView&&e.loadBufferView(t)});break;case`buffer`:r=this.loadBuffer(t);break;case`material`:r=this._invokeOne(function(e){return e.loadMaterial&&e.loadMaterial(t)});break;case`texture`:r=this._invokeOne(function(e){return e.loadTexture&&e.loadTexture(t)});break;case`skin`:r=this.loadSkin(t);break;case`animation`:r=this._invokeOne(function(e){return e.loadAnimation&&e.loadAnimation(t)});break;case`camera`:r=this.loadCamera(t);break;default:if(r=this._invokeOne(function(n){return n!=this&&n.getDependency&&n.getDependency(e,t)}),!r)throw Error(`Unknown type: `+e)}this.cache.add(n,r)}return r}getDependencies(e){let t=this.cache.get(e);if(!t){let n=this,r=this.json[e+(e===`mesh`?`es`:`s`)]||[];t=Promise.all(r.map(function(t,r){return n.getDependency(e,r)})),this.cache.add(e,t)}return t}loadBuffer(e){let t=this.json.buffers[e],n=this.fileLoader;if(t.type&&t.type!==`arraybuffer`)throw Error(`THREE.GLTFLoader: `+t.type+` buffer type is not supported.`);if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[K.KHR_BINARY_GLTF].body);let r=this.options;return new Promise(function(e,i){n.load(me.resolveURL(t.uri,r.path),e,void 0,function(){i(Error(`THREE.GLTFLoader: Failed to load buffer "`+t.uri+`".`))})})}loadBufferView(e){let t=this.json.bufferViews[e];return this.getDependency(`buffer`,t.buffer).then(function(e){let n=t.byteLength||0,r=t.byteOffset||0;return e.slice(r,r+n)})}loadAccessor(e){let t=this,n=this.json,r=this.json.accessors[e];if(r.bufferView===void 0&&r.sparse===void 0){let e=va[r.type],t=ha[r.componentType],n=r.normalized===!0,i=new t(r.count*e);return Promise.resolve(new M(i,e,n))}let i=[];return r.bufferView===void 0?i.push(null):i.push(this.getDependency(`bufferView`,r.bufferView)),r.sparse!==void 0&&(i.push(this.getDependency(`bufferView`,r.sparse.indices.bufferView)),i.push(this.getDependency(`bufferView`,r.sparse.values.bufferView))),Promise.all(i).then(function(e){let i=e[0],a=va[r.type],o=ha[r.componentType],s=o.BYTES_PER_ELEMENT,c=s*a,l=r.byteOffset||0,u=r.bufferView===void 0?void 0:n.bufferViews[r.bufferView].byteStride,d=r.normalized===!0,f,p;if(u&&u!==c){let e=Math.floor(l/u),n=`InterleavedBuffer:`+r.bufferView+`:`+r.componentType+`:`+e+`:`+r.count,c=t.cache.get(n);c||(f=new o(i,e*u,r.count*u/s),c=new g(f,u/s),t.cache.add(n,c)),p=new b(c,a,l%u/s,d)}else f=i===null?new o(r.count*a):new o(i,l,r.count*a),p=new M(f,a,d);if(r.sparse!==void 0){let t=va.SCALAR,n=ha[r.sparse.indices.componentType],s=r.sparse.indices.byteOffset||0,c=r.sparse.values.byteOffset||0,l=new n(e[1],s,r.sparse.count*t),u=new o(e[2],c,r.sparse.count*a);i!==null&&(p=new M(p.array.slice(),p.itemSize,p.normalized)),p.normalized=!1;for(let e=0,t=l.length;e<t;e++){let t=l[e];if(p.setX(t,u[e*a]),a>=2&&p.setY(t,u[e*a+1]),a>=3&&p.setZ(t,u[e*a+2]),a>=4&&p.setW(t,u[e*a+3]),a>=5)throw Error(`THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.`)}p.normalized=d}return p})}loadTexture(e){let t=this.json,n=this.options,r=t.textures[e].source,i=t.images[r],a=this.textureLoader;if(i.uri){let e=n.manager.getHandler(i.uri);e!==null&&(a=e)}return this.loadTextureImage(e,r,a)}loadTextureImage(e,t,n){let r=this,i=this.json,a=i.textures[e],o=i.images[t],s=(o.uri||o.bufferView)+`:`+a.sampler;if(this.textureCache[s])return this.textureCache[s];let c=this.loadImageSource(t,n).then(function(t){t.flipY=!1,t.name=a.name||o.name||``,t.name===``&&typeof o.uri==`string`&&o.uri.startsWith(`data:image/`)===!1&&(t.name=o.uri);let n=(i.samplers||{})[a.sampler]||{};return t.magFilter=ga[n.magFilter]||1006,t.minFilter=ga[n.minFilter]||1008,t.wrapS=_a[n.wrapS]||1e3,t.wrapT=_a[n.wrapT]||1e3,t.generateMipmaps=!t.isCompressedTexture&&t.minFilter!==1003&&t.minFilter!==1006,r.associations.set(t,{textures:e}),t}).catch(function(){return null});return this.textureCache[s]=c,c}loadImageSource(e,t){let n=this,r=this.json,i=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(e=>e.clone());let a=r.images[e],o=self.URL||self.webkitURL,s=a.uri||``,c=!1,l;if(t.isKTX2Loader===!0&&a.bufferView!==void 0)l=n.getDependency(`bufferView`,a.bufferView).then(function(e){return new Promise(function(n,r){t.parse(e,n,r)})});else{if(a.bufferView!==void 0)s=n.getDependency(`bufferView`,a.bufferView).then(function(e){c=!0;let t=new Blob([e],{type:a.mimeType});return s=o.createObjectURL(t)});else if(a.uri===void 0)throw Error(`THREE.GLTFLoader: Image `+e+` is missing URI and bufferView`);l=Promise.resolve(s).then(function(e){return new Promise(function(n,r){let a=n;t.isImageBitmapLoader===!0&&(a=function(e){let t=new te(e);t.needsUpdate=!0,n(t)}),t.load(me.resolveURL(e,i.path),a,void 0,r)})})}let u=l.then(function(e){return c===!0&&o.revokeObjectURL(s),Ta(e,a),e.userData.mimeType=a.mimeType||ja(a.uri),e}).catch(function(e){throw console.error(`THREE.GLTFLoader: Couldn't load texture`,s),e});return this.sourceCache[e]=u,u}assignTexture(e,t,n,r){let i=this;return this.getDependency(`texture`,n.index).then(function(a){if(!a)return null;if(n.texCoord!==void 0&&n.texCoord>0&&(a=a.clone(),a.channel=n.texCoord),i.extensions[K.KHR_TEXTURE_TRANSFORM]){let e=n.extensions===void 0?void 0:n.extensions[K.KHR_TEXTURE_TRANSFORM];if(e){let t=i.associations.get(a);a=i.extensions[K.KHR_TEXTURE_TRANSFORM].extendTexture(a,e),i.associations.set(a,t)}}return r!==void 0&&(a.colorSpace=r),e[t]=a,a})}assignFinalMaterial(e){let t=e.geometry,n=e.material,r=t.attributes.tangent===void 0,i=t.attributes.color!==void 0,a=t.attributes.normal===void 0;if(e.isPoints){let e=`PointsMaterial:`+n.uuid,t=this.cache.get(e);t||(t=new De,ge.prototype.copy.call(t,n),t.color.copy(n.color),t.map=n.map,t.sizeAttenuation=!1,this.cache.add(e,t)),n=t}else if(e.isLine){let e=`LineBasicMaterial:`+n.uuid,t=this.cache.get(e);t||(t=new m,ge.prototype.copy.call(t,n),t.color.copy(n.color),t.map=n.map,this.cache.add(e,t)),n=t}if(r||i||a){let e=`ClonedMaterial:`+n.uuid+`:`;r&&(e+=`derivative-tangents:`),i&&(e+=`vertex-colors:`),a&&(e+=`flat-shading:`);let t=this.cache.get(e);t||(t=n.clone(),i&&(t.vertexColors=!0),a&&(t.flatShading=!0),r&&(t.normalScale&&(t.normalScale.y*=-1),t.clearcoatNormalScale&&(t.clearcoatNormalScale.y*=-1)),this.cache.add(e,t),this.associations.set(t,this.associations.get(n))),n=t}e.material=n}getMaterialType(){return j}loadMaterial(e){let t=this,n=this.json,r=this.extensions,a=n.materials[e],o,s={},c=a.extensions||{},l=[];if(c[K.KHR_MATERIALS_UNLIT]){let e=r[K.KHR_MATERIALS_UNLIT];o=e.getMaterialType(),l.push(e.extendParams(s,a,t))}else{let n=a.pbrMetallicRoughness||{};if(s.color=new N(1,1,1),s.opacity=1,Array.isArray(n.baseColorFactor)){let e=n.baseColorFactor;s.color.setRGB(e[0],e[1],e[2],v),s.opacity=e[3]}n.baseColorTexture!==void 0&&l.push(t.assignTexture(s,`map`,n.baseColorTexture,se)),s.metalness=n.metallicFactor===void 0?1:n.metallicFactor,s.roughness=n.roughnessFactor===void 0?1:n.roughnessFactor,n.metallicRoughnessTexture!==void 0&&(l.push(t.assignTexture(s,`metalnessMap`,n.metallicRoughnessTexture)),l.push(t.assignTexture(s,`roughnessMap`,n.metallicRoughnessTexture))),o=this._invokeOne(function(t){return t.getMaterialType&&t.getMaterialType(e)}),l.push(Promise.all(this._invokeAll(function(t){return t.extendMaterialParams&&t.extendMaterialParams(e,s)})))}a.doubleSided===!0&&(s.side=2);let u=a.alphaMode||Sa.OPAQUE;if(u===Sa.BLEND?(s.transparent=!0,s.depthWrite=!1):(s.transparent=!1,u===Sa.MASK&&(s.alphaTest=a.alphaCutoff===void 0?.5:a.alphaCutoff)),a.normalTexture!==void 0&&o!==qe&&(l.push(t.assignTexture(s,`normalMap`,a.normalTexture)),s.normalScale=new i(1,1),a.normalTexture.scale!==void 0)){let e=a.normalTexture.scale;s.normalScale.set(e,e)}if(a.occlusionTexture!==void 0&&o!==qe&&(l.push(t.assignTexture(s,`aoMap`,a.occlusionTexture)),a.occlusionTexture.strength!==void 0&&(s.aoMapIntensity=a.occlusionTexture.strength)),a.emissiveFactor!==void 0&&o!==qe){let e=a.emissiveFactor;s.emissive=new N().setRGB(e[0],e[1],e[2],v)}return a.emissiveTexture!==void 0&&o!==qe&&l.push(t.assignTexture(s,`emissiveMap`,a.emissiveTexture,se)),Promise.all(l).then(function(){let n=new o(s);return a.name&&(n.name=a.name),Ta(n,a),t.associations.set(n,{materials:e}),a.extensions&&wa(r,n,a),n})}createUniqueName(e){let t=_e.sanitizeNodeName(e||``);return t in this.nodeNamesUsed?t+`_`+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){let t=this,n=this.extensions,r=this.primitiveCache;function i(e){return n[K.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(e,t).then(function(n){return Fa(n,e,t)})}let a=[];for(let n=0,o=e.length;n<o;n++){let o=e[n],s=Oa(o),c=r[s];if(c)a.push(c.promise);else{let e;e=o.extensions&&o.extensions[K.KHR_DRACO_MESH_COMPRESSION]?i(o):Fa(new D,o,t),o.mode===ma.TRIANGLE_STRIP?e=e.then(e=>En(e,1)):o.mode===ma.TRIANGLE_FAN&&(e=e.then(e=>En(e,2))),r[s]={primitive:o,promise:e},a.push(e)}}return Promise.all(a)}loadMesh(e){let t=this,n=this.json,r=this.extensions,i=n.meshes[e],a=i.primitives,o=[];for(let e=0,t=a.length;e<t;e++){let t=a[e].material===void 0?Ca(this.cache):this.getDependency(`material`,a[e].material);o.push(t)}return o.push(t.loadGeometries(a)),Promise.all(o).then(async function(n){let o=n.slice(0,n.length-1),s=n[n.length-1],c=[];for(let n=0,l=s.length;n<l;n++){let l=s[n],u=a[n],d,f=o[n];if(u.mode===ma.TRIANGLES||u.mode===ma.TRIANGLE_STRIP||u.mode===ma.TRIANGLE_FAN||u.mode===void 0){let e=i.isSkinnedMesh===!0,t=l.hasAttribute(`skinIndex`)&&l.hasAttribute(`skinWeight`);e&&t===!1&&console.warn(`THREE.GLTFLoader: Missing skinIndex or skinWeight attributes. Skinning disabled.`),d=e&&t?new ne(l,f):new O(l,f),d.isSkinnedMesh===!0&&d.normalizeSkinWeights()}else if(u.mode===ma.LINES)d=new pe(l,f);else if(u.mode===ma.LINE_STRIP)d=new fe(l,f);else if(u.mode===ma.LINE_LOOP)d=new ue(l,f);else if(u.mode===ma.POINTS)d=new ke(l,f);else throw Error(`THREE.GLTFLoader: Primitive mode unsupported: `+u.mode);Object.keys(d.geometry.morphAttributes).length>0&&Da(d,i),d.name=t.createUniqueName(i.name||`mesh_`+e),Ta(d,i),u.extensions&&wa(r,d,u),t.assignFinalMaterial(d),c.push(d)}for(let n=0,r=c.length;n<r;n++)t.associations.set(c[n],{meshes:e,primitives:n});if(c.length===1)return i.extensions&&wa(r,c[0],i),c[0];let l=new k;i.extensions&&wa(r,l,i),t.associations.set(l,{meshes:e});for(let e=0,t=c.length;e<t;e++)l.add(c[e]);return l})}loadCamera(e){let t,n=this.json.cameras[e],r=n[n.type];if(!r)console.warn(`THREE.GLTFLoader: Missing camera parameters.`);else return n.type===`perspective`?t=new Te(T.radToDeg(r.yfov),r.aspectRatio||1,r.znear||1,r.zfar||2e6):n.type===`orthographic`&&(t=new we(-r.xmag,r.xmag,r.ymag,-r.ymag,r.znear,r.zfar)),n.name&&(t.name=this.createUniqueName(n.name)),Ta(t,n),Promise.resolve(t)}loadSkin(t){let n=this.json.skins[t],r=[];for(let e=0,t=n.joints.length;e<t;e++)r.push(this._loadNodeShallow(n.joints[e]));return n.inverseBindMatrices===void 0?r.push(null):r.push(this.getDependency(`accessor`,n.inverseBindMatrices)),Promise.all(r).then(function(t){let r=t.pop(),i=t,a=[],o=[];for(let t=0,s=i.length;t<s;t++){let s=i[t];if(s){a.push(s);let n=new e;r!==null&&n.fromArray(r.array,t*16),o.push(n)}else console.warn(`THREE.GLTFLoader: Joint "%s" could not be found.`,n.joints[t])}return new c(a,o)})}loadAnimation(e){let t=this.json,n=this,r=t.animations[e],i=r.name?r.name:`animation_`+e,a=[],o=[],s=[],c=[],l=[];for(let e=0,t=r.channels.length;e<t;e++){let t=r.channels[e],n=r.samplers[t.sampler],i=t.target,u=i.node,d=r.parameters===void 0?n.input:r.parameters[n.input],f=r.parameters===void 0?n.output:r.parameters[n.output];i.node!==void 0&&(a.push(this.getDependency(`node`,u)),o.push(this.getDependency(`accessor`,d)),s.push(this.getDependency(`accessor`,f)),c.push(n),l.push(i))}return Promise.all([Promise.all(a),Promise.all(o),Promise.all(s),Promise.all(c),Promise.all(l)]).then(function(e){let t=e[0],a=e[1],o=e[2],s=e[3],c=e[4],l=[];for(let e=0,r=t.length;e<r;e++){let r=t[e],i=a[e],u=o[e],d=s[e],f=c[e];if(r===void 0)continue;r.updateMatrix&&r.updateMatrix();let p=n._createAnimationTracks(r,i,u,d,f);if(p)for(let e=0;e<p.length;e++)l.push(p[e])}let u=new Be(i,void 0,l);return Ta(u,r),u})}createNodeMesh(e){let t=this.json,n=this,r=t.nodes[e];return r.mesh===void 0?null:n.getDependency(`mesh`,r.mesh).then(function(e){let t=n._getNodeRef(n.meshCache,r.mesh,e);return r.weights!==void 0&&t.traverse(function(e){if(e.isMesh)for(let t=0,n=r.weights.length;t<n;t++)e.morphTargetInfluences[t]=r.weights[t]}),t})}loadNode(e){let t=this.json,n=this,r=t.nodes[e],i=n._loadNodeShallow(e),a=[],o=r.children||[];for(let e=0,t=o.length;e<t;e++)a.push(n.getDependency(`node`,o[e]));let s=r.skin===void 0?Promise.resolve(null):n.getDependency(`skin`,r.skin);return Promise.all([i,Promise.all(a),s]).then(function(e){let t=e[0],n=e[1],r=e[2];r!==null&&t.traverse(function(e){e.isSkinnedMesh&&e.bind(r,Ma)});for(let e=0,r=n.length;e<r;e++)t.add(n[e]);if(t.userData.pivot!==void 0&&n.length>0){let e=t.userData.pivot,r=n[0];t.pivot=new E().fromArray(e),t.position.x-=e[0],t.position.y-=e[1],t.position.z-=e[2],r.position.set(0,0,0),delete t.userData.pivot}return t})}_loadNodeShallow(t){let n=this.json,r=this.extensions,i=this;if(this.nodeCache[t]!==void 0)return this.nodeCache[t];let a=n.nodes[t],o=a.name?i.createUniqueName(a.name):``,s=[],c=i._invokeOne(function(e){return e.createNodeMesh&&e.createNodeMesh(t)});return c&&s.push(c),a.camera!==void 0&&s.push(i.getDependency(`camera`,a.camera).then(function(e){return i._getNodeRef(i.cameraCache,a.camera,e)})),i._invokeAll(function(e){return e.createNodeAttachment&&e.createNodeAttachment(t)}).forEach(function(e){s.push(e)}),this.nodeCache[t]=Promise.all(s).then(function(n){let s;if(s=a.isBone===!0?new We:n.length>1?new k:n.length===1?n[0]:new Fe,s!==n[0])for(let e=0,t=n.length;e<t;e++)s.add(n[e]);if(a.name&&(s.userData.name=a.name,s.name=o),Ta(s,a),a.extensions&&wa(r,s,a),a.matrix!==void 0){let t=new e;t.fromArray(a.matrix),s.applyMatrix4(t)}else a.translation!==void 0&&s.position.fromArray(a.translation),a.rotation!==void 0&&s.quaternion.fromArray(a.rotation),a.scale!==void 0&&s.scale.fromArray(a.scale);if(!i.associations.has(s))i.associations.set(s,{});else if(a.mesh!==void 0&&i.meshCache.refs[a.mesh]>1){let e=i.associations.get(s);i.associations.set(s,{...e})}return i.associations.get(s).nodes=t,s}),this.nodeCache[t]}loadScene(e){let t=this.extensions,n=this.json.scenes[e],r=this,i=new k;n.name&&(i.name=r.createUniqueName(n.name)),Ta(i,n),n.extensions&&wa(t,i,n);let a=n.nodes||[],o=[];for(let e=0,t=a.length;e<t;e++)o.push(r.getDependency(`node`,a[e]));return Promise.all(o).then(function(e){for(let t=0,n=e.length;t<n;t++){let n=e[t];n.parent===null?i.add(n):i.add(Fi(n))}return r.associations=(e=>{let t=new Map;for(let[e,n]of r.associations)(e instanceof ge||e instanceof te)&&t.set(e,n);return e.traverse(e=>{let n=r.associations.get(e);n!=null&&t.set(e,n)}),t})(i),i})}_createAnimationTracks(e,t,n,i,a){let o=[],s=e.name?e.name:e.uuid,c=[];function l(e){e.morphTargetInfluences&&c.push(e.name?e.name:e.uuid)}ba[a.path]===ba.weights?(l(e),e.isGroup&&e.children.forEach(l)):c.push(s);let u;switch(ba[a.path]){case ba.weights:u=Ce;break;case ba.rotation:u=$e;break;case ba.translation:case ba.scale:u=h;break;default:u=n.itemSize===1?Ce:h}let d=i.interpolation===void 0?r:xa[i.interpolation],f=this._getArrayFromAccessor(n);for(let e=0,n=c.length;e<n;e++){let n=new u(c[e]+`.`+ba[a.path],t.array,f,d);i.interpolation===`CUBICSPLINE`&&this._createCubicSplineTrackInterpolant(n),o.push(n)}return o}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){let e=Aa(t.constructor),n=new Float32Array(t.length);for(let r=0,i=t.length;r<i;r++)n[r]=t[r]*e;t=n}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(e){return new(this instanceof $e?pa:da)(this.times,this.values,this.getValueSize()/3,e)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}};function Pa(e,t,n){let r=t.attributes,i=new Se;if(r.POSITION!==void 0){let e=n.json.accessors[r.POSITION],t=e.min,a=e.max;if(t!==void 0&&a!==void 0){if(i.set(new E(t[0],t[1],t[2]),new E(a[0],a[1],a[2])),e.normalized){let t=Aa(ha[e.componentType]);i.min.multiplyScalar(t),i.max.multiplyScalar(t)}}else{console.warn(`THREE.GLTFLoader: Missing min/max properties for accessor POSITION.`);return}}else return;let a=t.targets;if(a!==void 0){let e=new E,t=new E;for(let r=0,i=a.length;r<i;r++){let i=a[r];if(i.POSITION!==void 0){let r=n.json.accessors[i.POSITION],a=r.min,o=r.max;if(a!==void 0&&o!==void 0){if(t.setX(Math.max(Math.abs(a[0]),Math.abs(o[0]))),t.setY(Math.max(Math.abs(a[1]),Math.abs(o[1]))),t.setZ(Math.max(Math.abs(a[2]),Math.abs(o[2]))),r.normalized){let e=Aa(ha[r.componentType]);t.multiplyScalar(e)}e.max(t)}else console.warn(`THREE.GLTFLoader: Missing min/max properties for accessor POSITION.`)}}i.expandByVector(e)}e.boundingBox=i;let o=new Pe;i.getCenter(o.center),o.radius=i.min.distanceTo(i.max)/2,e.boundingSphere=o}function Fa(e,t,n){let r=t.attributes,i=[];function a(t,r){return n.getDependency(`accessor`,t).then(function(t){e.setAttribute(r,t)})}for(let t in r){let n=ya[t]||t.toLowerCase();n in e.attributes||i.push(a(r[t],n))}if(t.indices!==void 0&&!e.index){let r=n.getDependency(`accessor`,t.indices).then(function(t){e.setIndex(t)});i.push(r)}return Qe.workingColorSpace!==`srgb-linear`&&`COLOR_0`in r&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${Qe.workingColorSpace}" not supported.`),Ta(e,t),Pa(e,t,n),Promise.all(i).then(function(){return t.targets===void 0?e:Ea(e,t.targets,n)})}function Ia(e,t){let n=new Set;e.traverse(e=>{let r=e;if(!r.isMesh)return;let i=Array.isArray(r.material)?r.material:[r.material];for(let e of i){let r=e;r&&r.isMeshStandardMaterial&&(n.has(r.uuid)||(n.add(r.uuid),La(r,t)))}})}function La(e,t){if(e.userData.__abyssWaterAbsorbed)return;e.userData.__abyssWaterAbsorbed=!0;let n=e.onBeforeCompile?.bind(e),r=e.customProgramCacheKey?.bind(e);e.onBeforeCompile=(e,r)=>{n?.(e,r),e.uniforms.uAbyssUnder=t.uUnderwater,e.uniforms.uAbyssCamDepth=t.uCameraDepth,e.uniforms.uAbyssAbsorb=t.uWaterAbsorb,e.uniforms.uAbyssScatter=t.uScatter,e.uniforms.uAbyssDeep=t.uWaterDeep,e.uniforms.uAbyssFogDensity=t.uFogDensity,e.vertexShader=`varying vec3 vAbyssWorld;\n${e.vertexShader}`.replace(`#include <begin_vertex>`,`#include <begin_vertex>
      vAbyssWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`),e.fragmentShader=`
      varying vec3 vAbyssWorld;
      uniform float uAbyssUnder;
      uniform float uAbyssCamDepth;
      uniform vec3 uAbyssAbsorb;
      uniform vec3 uAbyssScatter;
      uniform vec3 uAbyssDeep;
      uniform float uAbyssFogDensity;

      vec3 abyssWaterFog(vec3 color, float dist) {
        float d = max(uAbyssCamDepth, 0.0);
        vec3 sigma = uAbyssAbsorb * (0.85 + 0.45 * exp(-d / 55.0));
        vec3 trans = exp(-sigma * dist * (0.75 + uAbyssFogDensity * 12.0));
        float scatterAmount = 1.0 - exp(-dist * mix(0.006, 0.016, clamp(d / 450.0, 0.0, 1.0)));
        vec3 scatterCol = mix(uAbyssScatter * 0.52, uAbyssDeep * 0.95, clamp(d / 300.0, 0.0, 1.0));
        return color * trans + scatterCol * scatterAmount;
      }
      \n${e.fragmentShader}`,e.fragmentShader=e.fragmentShader.replace(`#include <tonemapping_fragment>`,`if (uAbyssUnder > 0.5) {
        float abyssDist = length(cameraPosition - vAbyssWorld);
        gl_FragColor.rgb = abyssWaterFog(gl_FragColor.rgb, abyssDist);
      }
      #include <tonemapping_fragment>`)},e.customProgramCacheKey=()=>`${r?r():``}|abyss-water-v1`,e.needsUpdate=!0}var Ra=`
  varying vec3 vHullWorld;
  float hullHash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float hullNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hullHash(i), hullHash(i + vec2(1.0, 0.0)), f.x),
               mix(hullHash(i + vec2(0.0, 1.0)), hullHash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float hullFbm(vec2 p) {
    float v = 0.0;
    float a = 0.55;
    for (int i = 0; i < 3; i++) {
      v += a * hullNoise(p);
      p = p * 2.03 + 17.1;
      a *= 0.5;
    }
    return v;
  }
`,za=`
  #include <begin_vertex>
  vHullWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
`;function Ba(e){e.onBeforeCompile=e=>{e.vertexShader=`varying vec3 vHullWorld;\n${e.vertexShader}`.replace(`#include <begin_vertex>`,za),e.fragmentShader=`${Ra}\n${e.fragmentShader}`,e.fragmentShader=e.fragmentShader.replace(`#include <color_fragment>`,`#include <color_fragment>
      {
        vec3 wp = vHullWorld;
        float n1 = hullFbm(wp.xz * 1.7 + wp.y * 0.42);
        float broad = hullFbm(wp.xz * 0.22 + wp.y * 0.07);
        float n2 = hullNoise(wp.xy * 4.7 + wp.z * 1.9);
        // 0.24 m tile grid; grout lines read as individual anechoic tiles.
        vec2 tile = fract(wp.xz * 4.166 + vec2(wp.y * 0.12));
        float edge = min(min(tile.x, 1.0 - tile.x), min(tile.y, 1.0 - tile.y));
        float seam = smoothstep(0.015, 0.07, edge);
        diffuseColor.rgb *= 0.76 + 0.32 * n1;
        diffuseColor.rgb *= 0.82 + 0.30 * broad;
        diffuseColor.rgb *= mix(0.42, 1.0, seam);
        // circumferential welds every 3.2 m, longitudinal every 5.5 m
        float weldH = abs(fract(wp.y / 3.2 + 0.5) - 0.5);
        float weldV = abs(fract((wp.z + wp.x * 0.35) / 5.5 + 0.5) - 0.5);
        float weld = smoothstep(0.012, 0.0, weldH) + smoothstep(0.006, 0.0, weldV);
        diffuseColor.rgb *= 1.0 - clamp(weld, 0.0, 1.0) * 0.32;
        // marine growth: a soft film that lives near the waterline
        float algae = smoothstep(2.5, -0.3, wp.y) * smoothstep(-3.2, -0.6, wp.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.052, 0.078, 0.042), algae * 0.52);
        // rust bleeding down from the casing and fittings
        float rustStreak = smoothstep(0.68, 0.95, hullNoise(vec2((wp.x + wp.z) * 1.4, wp.y * 0.09)));
        float rustBand = smoothstep(4.2, 1.0, wp.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.06, 0.032), rustStreak * rustBand * 0.4);
        // chipped / replaced panels, a little warmer
        float panelPatch = smoothstep(0.73, 0.86, hullNoise(wp.xz * 0.33 + 9.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.105, 0.11, 0.112), panelPatch * 0.35);
      }`),e.fragmentShader=e.fragmentShader.replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
      {
        float rn = hullNoise(vHullWorld.xz * 3.1 + vHullWorld.y * 1.4);
        roughnessFactor = clamp(roughnessFactor * (0.82 + 0.34 * rn), 0.08, 1.0);
        float wet = smoothstep(1.2, -0.5, vHullWorld.y) * smoothstep(-2.8, -0.4, vHullWorld.y);
        roughnessFactor = mix(roughnessFactor, 0.34, wet * 0.7);
      }`)},e.customProgramCacheKey=()=>`abyssal-anechoic-v1`}function Va(e){e.onBeforeCompile=e=>{e.vertexShader=`varying vec3 vHullWorld;\n${e.vertexShader}`.replace(`#include <begin_vertex>`,za),e.fragmentShader=`${Ra}\n${e.fragmentShader}`,e.fragmentShader=e.fragmentShader.replace(`#include <color_fragment>`,`#include <color_fragment>
      {
        vec3 wp = vHullWorld;
        float grime = hullFbm(wp.xz * 0.75 + wp.y * 0.21);
        float streak = hullNoise(vec2(wp.x * 5.2 + wp.z * 5.2, wp.y * 0.42));
        float rust = smoothstep(0.56, 0.92, streak) * smoothstep(7.0, -1.0, wp.y);
        diffuseColor.rgb *= 0.86 + 0.25 * grime;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.19, 0.085, 0.035), rust * 0.55);
        // sun-bleached upper works
        diffuseColor.rgb *= mix(1.0, 1.1, smoothstep(6.0, 10.0, wp.y));
      }`),e.fragmentShader=e.fragmentShader.replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor * (0.85 + 0.28 * hullNoise(vHullWorld.xz * 1.9)), 0.1, 1.0);
      `)},e.customProgramCacheKey=()=>`abyssal-paint-v1`}function Ha(e){let t=new Set;e.traverse(e=>{let n=e;if(!n.isMesh)return;let r=Array.isArray(n.material)?n.material:[n.material];for(let e of r){let n=e;n.isMeshStandardMaterial&&!t.has(n.uuid)&&(t.add(n.uuid),n.name===`hull_anechoic`?Ba(n):n.name===`hull_paint`&&Va(n),n.needsUpdate=!0)}})}var q=(e,t,n)=>Math.max(t,Math.min(n,e));function Ua(e,t){return(t-e+540)%360-180}function Wa(e){return(e%360+360)%360}var Ga=186e4,Ka=9.81,qa=1025,Ja=Ga*Ka,Ya=52e4,Xa=class{position=new E(0,0,-60);quaternion=new P;velocity=new E;angular=new E;runtime={throttle:0,rudder:0,planes:0,targetBallast:.1,ballast:.1,rpm:0,air:100,battery:100,autoDepth:null,autoHeading:null,lightState:[!1,!0,!1]};command={throttle:0,rudder:0,planes:0,ballastFlood:!1,ballastBlow:!1};helmOffset=0;time=0;get forward(){return new E(0,0,1).applyQuaternion(this.quaternion)}get up(){return new E(0,1,0).applyQuaternion(this.quaternion)}get right(){return new E(1,0,0).applyQuaternion(this.quaternion)}get depth(){return-this.position.y}get speedKnots(){return this.velocity.length()*1.94384}setCommand(e){Object.assign(this.command,e)}setAutoDepth(e){this.runtime.autoDepth=e}setAutoHeading(e){this.runtime.autoHeading=e}teleport(e,t,n,r=0){this.position.set(e,t,n);let i=new P().setFromAxisAngle(new E(0,1,0),r*Math.PI/180);this.quaternion.copy(i),this.velocity.set(0,0,0),this.angular.set(0,0,0)}state(){let e=this.forward,t=this.right,n=Math.asin(q(e.y,-1,1)),r=Math.asin(q(t.y,-1,1));return{depth:this.depth,speedKnots:this.speedKnots,heading:Wa(Math.atan2(e.x,e.z)*180/Math.PI),pitch:n*180/Math.PI,roll:r*180/Math.PI,ballast:this.runtime.ballast,battery:this.runtime.battery,air:this.runtime.air,rpm:this.runtime.rpm,autoDepth:this.runtime.autoDepth,autoHeading:this.runtime.autoHeading}}update(e,t){this.time=t;let n=this.runtime,r=this.forward;this.up;let i=this.command.throttle;n.throttle+=(i-n.throttle)*(1-Math.exp(-2*e)),n.rpm+=(Math.abs(n.throttle)-n.rpm)*(1-Math.exp(-(n.throttle>n.rpm?.55:.3)*e));let a=this.command.rudder,o=this.command.planes;if(n.autoHeading!==null&&(a=q(Ua(Wa(this.state().heading),n.autoHeading)*.018,-1,1)),n.autoDepth!==null){let e=n.autoDepth-this.depth,t=r.y;o=q(-(q(e*.035,-.35,.35)-t)*3.2,-1,1)}n.rudder+=(a-n.rudder)*(1-Math.exp(-2.8*e)),n.planes+=(o-n.planes)*(1-Math.exp(-2.2*e));let s=this.command.ballastFlood,c=this.command.ballastBlow;s&&n.air>2&&(n.ballast=Math.min(1,n.ballast+e/18)),c&&(n.ballast=Math.max(0,n.ballast-e/12)),c&&n.ballast>.02&&(n.air=Math.max(0,n.air-e*1.7)),!c&&this.position.y>-4&&n.air<100&&(n.air=Math.min(100,n.air+e*2.5));let l=new E(0,-18246600,0),u=T.smoothstep(-this.position.y,-4.4,4.4),d=Ja*(1+(.5-n.ballast)*.36)*u;if(l.y+=d,this.position.y>-3&&n.ballast<.4){let e=(.4-n.ballast)*2.2*q((this.position.y+4)/4,0,1);l.y+=Ja*e}if(this.position.y>-2.5&&n.ballast<.4){let i=At(this.position.x,this.position.z,t,1),a=Math.exp(-Math.max(this.position.y,-4.5)/4);l.y+=(i-this.position.y*.6)*Ja*.18*a,l.y-=this.velocity.y*Ga*1.5*a;let[o,s]=jt(this.position.x,this.position.z,t,1),c=o*.45,u=s*.55,d=new E(-c*Ja*.8,0,-u*Ja*.8).applyQuaternion(this.quaternion.clone().invert());l.x+=0;let f=this.quaternion.clone().invert(),p=this.velocity.clone().applyQuaternion(f),m=new E(-.5*qa*170*p.x*Math.abs(p.x),-.5*qa*620*p.y*Math.abs(p.y),-.5*qa*18*p.z*Math.abs(p.z)).applyQuaternion(this.quaternion);l.add(m),l.addScaledVector(r,n.throttle*Ya*(.3+.7*n.rpm)),l.y-=this.velocity.y*Ga*.18;let h=Math.max(this.velocity.length(),.4),g=Math.asin(q(this.velocity.y/h,-1,1)),_=Math.asin(q(r.y,-1,1))-g;l.y+=Math.sin(_)*Math.min(h,8)*42e5,l.y-=n.planes*Math.min(h,8)*11e5;let v=l.divideScalar(Ga*1.12);this.velocity.addScaledVector(v,e),this.position.addScaledVector(this.velocity,e);let y=Math.max(this.velocity.length(),.2),b=new E,x=Math.min(y,6);b.x+=n.planes*8e6*x*x,b.y+=n.rudder*6e6*x*x;let ee=r.y;b.x+=ee*3e8;let S=this.right,C=Math.asin(q(S.y,-1,1));b.z+=this.angular.y*y*4e7,b.z-=C*14e7,b.add(d),b.x-=this.angular.x*135e7,b.y-=this.angular.y*15e8,b.z-=this.angular.z*7e7;let te=new E(9e8,9e8,8e7);this.angular.x+=b.x/te.x*e,this.angular.y+=b.y/te.y*e,this.angular.z+=b.z/te.z*e,this.integrateRotation(e),n.battery=Math.max(0,n.battery-e*(.003+.012*Math.abs(n.throttle)));return}let f=this.quaternion.clone().invert(),p=this.velocity.clone().applyQuaternion(f),m=new E(-.5*qa*190*p.x*Math.abs(p.x),-.5*qa*800*p.y*Math.abs(p.y),-.5*qa*18*p.z*Math.abs(p.z));l.add(m.applyQuaternion(this.quaternion)),l.addScaledVector(r,n.throttle*Ya*(.3+.7*n.rpm)),l.y-=this.velocity.y*Ga*.35;let h=Math.max(this.velocity.length(),.4),g=Math.asin(q(this.velocity.y/h,-1,1)),_=Math.asin(q(r.y,-1,1))-g;l.y+=Math.sin(_)*Math.min(h,8)*15e6,l.y-=n.planes*Math.min(h,8)*34e5;let v=l.divideScalar(Ga*1.15);this.velocity.addScaledVector(v,e),this.position.addScaledVector(this.velocity,e);let y=Math.max(this.velocity.length(),.2),b=new E,x=Math.min(y,6);b.x+=n.planes*8e6*x*x,b.y+=n.rudder*6e6*x*x,b.x+=r.y*3e8;let ee=this.right,S=Math.asin(q(ee.y,-1,1));b.z+=this.angular.y*y*42e6,b.z-=S*16e7,b.x-=this.angular.x*14e8,b.y-=this.angular.y*155e7,b.z-=this.angular.z*75e6;let C=new E(9e8,9e8,8e7);this.angular.x+=b.x/C.x*e,this.angular.y+=b.y/C.y*e,this.angular.z+=b.z/C.z*e,this.integrateRotation(e),n.battery=Math.max(0,n.battery-e*(.0025+.011*Math.abs(n.throttle)))}integrateRotation(e){let t=this.angular.x*e,n=this.angular.y*e,r=this.angular.z*e,i=new P().setFromEuler(new Ye(t,n,r,`XYZ`));this.quaternion.multiply(i),this.quaternion.normalize()}resolveGround(e){for(let[t,n,r]of[[0,0,28],[0,0,18],[0,0,0],[0,0,-18],[0,0,-28],[0,-4.2,0],[4.2,0,0],[-4.2,0,0]]){let i=new E(t,n,r).applyQuaternion(this.quaternion).add(this.position),a=e(i.x,i.z),o=i.y-a;o<.9&&(this.position.y+=.9-o,this.velocity.y<0&&(this.velocity.y*=-.15),this.velocity.multiplyScalar(.992))}}},Za=class{group=new k;physics=new Xa;ready=!1;usingBlenderArt=!1;pivots={};floodlights=[];navLights=[];lightCones=[];placeholder=null;interiorShellVisible=!1;uniforms;visuals={prop:0,rudder:0,planes:0};loaded;loadingPromise;time=0;constructor(e){this.uniforms=e,this.group.name=`Erebus`,this.group.add(this.physicsGroup()),this.buildPlaceholder(),this.ready=!0,this.loadingPromise=this.loadBlenderExterior().catch(e=>{console.info(`[sub] Blender exterior unavailable, using procedural stand-in.`,e?.message??e)}),this.loaded=()=>void 0}get position(){return this.physics.position}get quaternion(){return this.physics.quaternion}get forward(){return this.physics.forward}get speedKnots(){return this.physics.speedKnots}get depth(){return this.physics.depth}get state(){return this.physics.state()}setHelm(e){this.physics.setCommand(e)}setBallast(e){this.physics.runtime.ballast=q(e,0,1),this.physics.runtime.targetBallast=q(e,0,1)}setAutoDepth(e){this.physics.setAutoDepth(e)}setAutoHeading(e){this.physics.setAutoHeading(e)}setLights(e,t,n){this.physics.runtime.lightState=[e,t,n];for(let t of this.floodlights)t.visible=e;for(let t of this.lightCones)t.visible=e;this.group.traverse(e=>{let r=e.material;r&&r.emissive&&e.userData.interiorGlow&&(r.emissiveIntensity=t?n?.32:1.1:0,n?r.emissive.set(`#ff2d12`):!n&&e.userData.warmGlow&&r.emissive.set(`#ffb46a`))})}setInteriorVisible(e){this.interiorShellVisible=e,this.placeholder&&(this.placeholder.visible=!e)}teleport(e,t,n,r=0){this.physics.teleport(e,t,n,r),this.syncVisualTransform()}update(e,t){this.time=t;let n=1/120;this.accumulator+=Math.min(e,.1);let r=0;for(;this.accumulator>=n&&r<6;)this.physics.update(n,t),this.accumulator-=n,r++;this.syncVisualTransform(),this.updateVisuals(e),this.uniforms.uSubPos.value.copy(this.physics.position),this.uniforms.uSubVel.value.copy(this.physics.velocity),this.uniforms.uSubForward.value.copy(this.physics.forward),this.uniforms.uSubThrottle.value=this.physics.runtime.throttle}accumulator=0;syncVisualTransform(){this.group.position.copy(this.physics.position),this.group.quaternion.copy(this.physics.quaternion)}updateVisuals(e){let t=this.physics.runtime;this.visuals.prop+=t.rpm*e*16,this.pivots.propeller&&(this.pivots.propeller.rotation.z=this.visuals.prop),this.visuals.rudder+=(t.rudder-this.visuals.rudder)*(1-Math.exp(-5*e)),this.pivots.rudder&&(this.pivots.rudder.rotation.y=-this.visuals.rudder*.55),this.visuals.planes+=(t.planes-this.visuals.planes)*(1-Math.exp(-4*e)),this.pivots.planePort&&(this.pivots.planePort.rotation.x=this.visuals.planes*.42),this.pivots.planeStbd&&(this.pivots.planeStbd.rotation.x=this.visuals.planes*.42),this.pivots.manipulator&&(this.pivots.manipulator.rotation.y=Math.sin(this.time*.2)*.03);let n=this.physics.runtime.lightState[0]===!0,r=this.uniforms.uUnderwater.value>.5;for(let e of this.lightCones){let i=e.material;i.uniforms?.uOpacity?(i.uniforms.uTime.value=this.time,e.visible=n&&r&&!this.interiorShellVisible):i.opacity=.028+Math.max(0,t.throttle)*.012}}physicsGroup(){let e=new k;return e.name=`PhysicsRoot`,e}buildPlaceholder(){let e=new k;e.name=`PlaceholderHull`;let t=new j({color:`#171c21`,roughness:.68,metalness:.28,envMapIntensity:.6}),r=new j({color:`#59626a`,roughness:.62,metalness:.3,envMapIntensity:.7}),i=new j({color:`#0c0f11`,roughness:.8,metalness:.2}),a=new j({color:`#6d5638`,roughness:.42,metalness:.85}),o=new j({color:`#3c4248`,roughness:.5,metalness:.75}),s=new j({color:`#b5892a`,roughness:.55,metalness:.2}),c=new j({color:`#0a1a1c`,emissive:`#ffb46a`,emissiveIntensity:.9,roughness:.15,metalness:.1}),u=[],d=[];for(let e=0;e<=64;e++){let t=-31.5+e/64*63,n=t/31.5,r=4.2*Math.sqrt(Math.max(0,1-Math.abs(n)**3.2));t>22&&(r*=Math.max(.1,1-(t-22)/12.5)),t<-27&&(r*=Math.max(.35,1-(-27-t)/8)),t>31&&(r*=.5),u.push(t),d.push(r)}let f=[],p=[],m=[];for(let e=0;e<=64;e++){let t=u[e],n=d[e];for(let r=0;r<=48;r++){let i=r/48*Math.PI*2,a=Math.cos(i)*n*.98,o=Math.sin(i)*n;o<0&&(o*=.88);let s=t>20?(t-20)*.04:t<-24?(-24-t)*.05:0;f.push(a,o+s,t),m.push(r/48,e/64)}}for(let e=0;e<64;e++)for(let t=0;t<48;t++){let n=e*49+t,r=n+48+1;p.push(n,r,n+1,n+1,r,r+1)}let h=new D;h.setAttribute(`position`,new l(f,3)),h.setAttribute(`uv`,new l(m,2)),h.setIndex(p),h.computeVertexNormals();let g=new O(h,t);g.castShadow=!0,g.receiveShadow=!0,g.name=`PlaceholderHullMesh`,e.add(g);let v=new O(new Ke(2.25,3.9,8.4,3,.32),r);v.position.set(0,5.55,7.6),v.scale.set(1,1,1),v.castShadow=!0,v.receiveShadow=!0,e.add(v);let y=new O(new Ke(1.5,.5,7.2,2,.18),i);y.position.set(0,7.5,7.4),e.add(y);let b=new O(new A(1.16,.55,2.5),i);b.position.set(0,7.8,6.5),e.add(b);let x=new O(new F(.62,.62,.06,24,1,!0,0,Math.PI),new j({color:`#a9c0bd`,transparent:!0,opacity:.26,roughness:.08,metalness:.1,side:2}));x.position.set(0,8.25,6.1),x.rotation.x=Math.PI/2,x.rotation.z=Math.PI,e.add(x);for(let[t,r]of[7.3,6.2,5.2,4.1].entries()){let a=new O(new F(.075,.09,2.6+t*.35,10),o);a.position.set(t%2==0?-.32:.32,8.2+t*.2,r),e.add(a);let s=new O(new n(.09,8,6),i);s.position.copy(a.position),s.position.y+=1.3+t*.18,e.add(s)}let ee=new A(7.4,.2,2.6),S=new k;S.name=`PIVOT_plane_port`,S.position.set(0,0,-26);let C=new O(ee,r);C.position.x=-0,S.add(C),e.add(S),this.pivots.planePort=S;let te=new k;te.name=`PIVOT_plane_stbd`,te.position.set(0,0,-26),e.add(te),this.pivots.planeStbd=te;let ne=new k;ne.name=`PIVOT_rudder`,ne.position.set(0,0,-29);let w=new O(new A(.28,3.3,2.5),r);w.position.set(0,.7,0),ne.add(w),e.add(ne),this.pivots.rudder=ne;let re=new k;re.name=`PIVOT_propeller`,re.position.set(0,0,-32.2);let T=new O(new F(.5,.32,1.3,16),a);T.rotation.x=Math.PI/2,re.add(T);for(let e=0;e<7;e++){let t=new O(new A(.28,2.1,.1),a);t.position.y=1.35,t.rotation.z=.5;let n=new k;n.rotation.z=e/7*Math.PI*2,n.add(t),re.add(n)}e.add(re),this.pivots.propeller=re;let ie=new O(new _(2.35,.16,10,40),o);ie.position.set(0,0,-32.2),ie.rotation.y=0,e.add(ie);for(let t=0;t<5;t++){let n=-12+t*4.6;for(let t of[-1,1]){let r=new O(new F(.22,.26,.16,16),c);r.rotation.z=Math.PI/2,r.position.set(t*4,.9,n),r.userData.interiorGlow=!0,r.userData.warmGlow=!0,e.add(r)}}for(let t of[10.5,-12.5]){let n=new O(new F(.55,.62,.22,20),s);n.position.set(0,4.15,t),e.add(n)}let ae=new j({color:`#cfd8d0`,emissive:`#ffe6b8`,emissiveIntensity:3,roughness:.3,metalness:.4});for(let t of[-2.3,2.3]){let n=new O(new F(.26,.3,.35,16),o);n.rotation.x=Math.PI/2,n.position.set(t,1.1,27.8),e.add(n);let r=new O(new Oe(.24,16),ae);r.position.set(t,1.1,27.99),e.add(r);let i=new Ne(`#ffe2b0`,0,120,.36,.65,1.25);i.position.set(t,1.1,28),i.target.position.set(t*2.2,-1.2,68),i.castShadow=!1,i.visible=!1,e.add(i),e.add(i.target),this.floodlights.push(i);let a=new O(new be(8.5,52,24,1,!0),new qe({color:`#ffd9a1`,transparent:!0,opacity:.035,blending:2,depthWrite:!1,side:2,fog:!1}));a.position.set(t,.2,55),a.rotation.x=-Math.PI/2,a.visible=!1,a.renderOrder=3,e.add(a),this.lightCones.push(a),i.intensity=26e3}let oe=new O(new n(.13,10,8),new j({color:`#3a0806`,emissive:`#ff2a12`,emissiveIntensity:4}));oe.position.set(-1.1,6.8,3.5);let se=new O(new n(.13,10,8),new j({color:`#052009`,emissive:`#2aff6a`,emissiveIntensity:4}));se.position.set(1.1,6.8,3.5),e.add(oe,se),this.navLights.push(oe,se),this.placeholder=e,this.group.add(e)}async loadBlenderExterior(){let e=(await new Li().loadAsync(`./models/sub_exterior.glb?v=20261212`)).scene;e.name=`BlenderExterior`,e.updateMatrixWorld(!0),Ha(e),Ia(e,this.uniforms);let t=new Se().setFromObject(e).getSize(new E);console.info(`[sub] loaded exterior ${t.x.toFixed(1)} x ${t.y.toFixed(1)} x ${t.z.toFixed(1)} m`),t.z,e.traverse(e=>{let t=e;if(t.isMesh){t.castShadow=!0,t.receiveShadow=!0;let e=t.material;e&&e.isMeshStandardMaterial&&(e.envMapIntensity=.85,e.needsUpdate=!0)}}),this.pivots={propeller:e.getObjectByName(`PIVOT_propeller`)??void 0,rudder:e.getObjectByName(`PIVOT_rudder`)??void 0,planePort:e.getObjectByName(`PIVOT_plane_port`)??void 0,planeStbd:e.getObjectByName(`PIVOT_plane_stbd`)??void 0,periscope:e.getObjectByName(`PIVOT_periscope`)??void 0,radar:e.getObjectByName(`PIVOT_mast_radar`)??void 0,manipulator:e.getObjectByName(`PIVOT_manipulator`)??void 0},e.updateWorldMatrix(!0,!0);for(let t of[`SOCKET_floodlight_1`,`SOCKET_floodlight_2`]){let n=e.getObjectByName(t);if(!n)continue;let r=new E;n.getWorldPosition(r),e.worldToLocal(r);let i=new Ne(`#ffe4b8`,32e3,95,.46,.62,1.25);i.position.copy(r);let a=new E(0,-26,46),o=a.clone().normalize();i.target.position.copy(r).add(a),i.visible=!0,e.add(i,i.target),this.floodlights.push(i);let s=new be(8.6,46,28,1,!0);s.translate(0,-23,0),s.computeVertexNormals();let c=new Xe({uniforms:{uColor:{value:new N(`#d9e8e2`)},uOpacity:{value:.24},uTime:{value:0},uLength:{value:46}},vertexShader:`
          uniform float uLength;
          varying vec3 vViewPos;
          varying vec3 vViewNormal;
          varying float vAlong;
          void main() {
            vAlong = clamp(-position.y / uLength, 0.0, 1.0);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = mv.xyz;
            vViewNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mv;
          }
        `,fragmentShader:`
          uniform vec3 uColor;
          uniform float uOpacity;
          uniform float uTime;
          varying vec3 vViewPos;
          varying vec3 vViewNormal;
          varying float vAlong;
          void main() {
            vec3 V = normalize(-vViewPos);
            float facing = max(dot(normalize(vViewNormal), V), 0.0);
            // Soft shaft: fade from the cone's silhouette toward a brighter
            // core so the mesh never reads as a solid wedge.
            float radial = smoothstep(0.02, 0.85, facing);
            float head = smoothstep(0.0, 0.16, vAlong);
            float tail = 1.0 - smoothstep(0.42, 1.0, vAlong);
            float flicker = 0.95 + 0.05 * sin(uTime * 6.0 + vAlong * 8.0);
            float a = radial * head * tail * uOpacity * flicker;
            gl_FragColor = vec4(uColor * a, a);
          }
        `,transparent:!0,blending:2,depthWrite:!1,depthTest:!0,side:2,fog:!1}),l=new O(s,c);l.name=`FloodBeam_${t}`,l.position.copy(r),l.quaternion.setFromUnitVectors(new E(0,-1,0),o),l.visible=!1,l.renderOrder=3,e.add(l),this.lightCones.push(l)}this.placeholder&&=(this.group.remove(this.placeholder),this.placeholder.traverse(e=>{let t=e;t.geometry&&t.geometry.dispose()}),null);let n=e=>{let t=e;for(;t;){if(t.name===`PlaceholderHull`)return!0;t=t.parent}return!1};this.floodlights=this.floodlights.filter(e=>!n(e)),this.lightCones=this.lightCones.filter(e=>!n(e)),this.group.add(e),this.usingBlenderArt=!0;let[r,i,a]=this.physics.runtime.lightState;this.setLights(r,i,a),this.loaded()}async whenLoaded(){return this.loadingPromise}};function Qa(e,t=2.5){let n=e.sampleRate,r=e.createBuffer(2,Math.floor(n*t),n);for(let e=0;e<2;e++){let t=r.getChannelData(e),n=0;for(let e=0;e<t.length;e++){let r=Math.random()*2-1;n=n*.965+r*.035,t[e]=n*4.2}}return r}var $a=class{ctx=null;master;engineBus;waterBus;ambientBus;cueBus;humA;humB;humGain;washGain;washFilter;rushGain;rushFilter;creakTimer=14;pingTimer=26;started=!1;paused=!1;volume=.8;noiseBuffer=null;alarmNodes=null;get ready(){return this.started}init(){if(this.ctx){this.ctx.state===`suspended`&&this.ctx.resume(),this.started=!0;return}let e=window.AudioContext??window.webkitAudioContext;if(!e)return;let t=new e;this.ctx=t,this.started=!0,this.master=t.createGain(),this.master.gain.value=this.volume,this.master.connect(t.destination),this.engineBus=t.createGain(),this.engineBus.gain.value=0,this.engineBus.connect(this.master),this.waterBus=t.createGain(),this.waterBus.gain.value=0,this.waterBus.connect(this.master),this.ambientBus=t.createGain(),this.ambientBus.gain.value=.5,this.ambientBus.connect(this.master),this.cueBus=t.createGain(),this.cueBus.gain.value=.85,this.cueBus.connect(this.master),this.humGain=t.createGain(),this.humGain.gain.value=.04;let n=t.createBiquadFilter();n.type=`lowpass`,n.frequency.value=220,n.Q.value=.7,this.humGain.connect(n).connect(this.engineBus),this.humA=t.createOscillator(),this.humA.type=`sawtooth`,this.humA.frequency.value=58,this.humB=t.createOscillator(),this.humB.type=`triangle`,this.humB.frequency.value=116;let r=t.createGain();r.gain.value=.35,this.humA.connect(this.humGain),this.humB.connect(r).connect(this.humGain),this.humA.start(),this.humB.start(),this.noiseBuffer=Qa(t);let i=t.createBufferSource();i.buffer=this.noiseBuffer,i.loop=!0,this.washFilter=t.createBiquadFilter(),this.washFilter.type=`bandpass`,this.washFilter.frequency.value=420,this.washFilter.Q.value=.65,this.washGain=t.createGain(),this.washGain.gain.value=0,i.connect(this.washFilter).connect(this.washGain).connect(this.waterBus),i.start();let a=t.createBufferSource();a.buffer=this.noiseBuffer,a.loop=!0,a.playbackRate.value=.83,this.rushFilter=t.createBiquadFilter(),this.rushFilter.type=`lowpass`,this.rushFilter.frequency.value=900,this.rushGain=t.createGain(),this.rushGain.gain.value=0,a.connect(this.rushFilter).connect(this.rushGain).connect(this.waterBus),a.start();let o=t.createOscillator();o.type=`sine`,o.frequency.value=31;let s=t.createGain();s.gain.value=.035;let c=t.createOscillator();c.type=`sine`,c.frequency.value=.07;let l=t.createGain();l.gain.value=.012,c.connect(l).connect(s.gain),o.connect(s).connect(this.ambientBus),o.start(),c.start(),this.startAmbient()}startAmbient(){if(!this.ctx)return;let e=()=>{this.ctx&&!this.paused&&(this.ping(.35),this.pingTimer=24+Math.random()*20,window.setTimeout(e,this.pingTimer*1e3))};window.setTimeout(e,9e3)}setVolume(e){this.volume=Math.max(0,Math.min(1,e)),this.ctx&&this.master&&this.master.gain.setTargetAtTime(this.volume,this.ctx.currentTime,.1)}setPaused(e){if(this.paused=e,!this.ctx)return;let t=e?.12:1;this.master.gain.setTargetAtTime(this.volume*t,this.ctx.currentTime,.25)}update(e,t){if(!this.ctx||!this.started)return;let n=this.ctx.currentTime,r=Math.max(0,Math.min(1,t.rpm)),i=Math.min(1,t.speedKnots/12),a=Math.max(0,t.depth),o=this.paused?.1:.35+r*.65;this.engineBus.gain.setTargetAtTime(o*.3,n,.4),this.humA.frequency.setTargetAtTime(52+r*20,n,1.2),this.humB.frequency.setTargetAtTime(104+r*38,n,1.2);let s=this.paused?0:Math.min(1,i*1.4+r*.25);this.washGain.gain.setTargetAtTime(s*.22,n,.35),this.washFilter.frequency.setTargetAtTime(320+i*900+r*180,n,.5);let c=this.paused?0:(t.underwater?.05:.12)+i*.3;this.rushGain.gain.setTargetAtTime(c*.14,n,.5),this.rushFilter.frequency.setTargetAtTime(420+i*700+a*1.2,n,.6),this.creakTimer-=e,this.creakTimer<=0&&(this.creakTimer=16+Math.random()*40,this.creak(a)),this.ambientBus.gain.setTargetAtTime(this.paused?.05:.22+Math.min(.2,a/900),n,1.2)}creak(e=40){if(!this.ctx||!this.noiseBuffer)return;let t=this.ctx,n=t.createBufferSource();n.buffer=this.noiseBuffer;let r=t.createBiquadFilter();r.type=`bandpass`,r.frequency.value=90+Math.random()*120,r.Q.value=3.5;let i=t.createGain(),a=t.currentTime,o=.5+Math.random()*.9;i.gain.setValueAtTime(0,a),i.gain.linearRampToValueAtTime(.06+Math.min(.12,e/5e3),a+.08),i.gain.exponentialRampToValueAtTime(1e-4,a+o),n.connect(r).connect(i).connect(this.cueBus),n.start(a),n.stop(a+o+.1)}ping(e=1){if(!this.ctx)return;let t=this.ctx,n=t.currentTime,r=t.createOscillator();r.type=`sine`,r.frequency.setValueAtTime(980,n),r.frequency.exponentialRampToValueAtTime(920,n+1.4);let i=t.createGain();i.gain.setValueAtTime(1e-4,n),i.gain.exponentialRampToValueAtTime(.075*e,n+.012),i.gain.exponentialRampToValueAtTime(1e-4,n+2.2);let a=t.createDelay(2.5);a.delayTime.value=.42;let o=t.createGain();o.gain.value=.32;let s=t.createGain();s.gain.value=.4,r.connect(i),i.connect(this.cueBus),i.connect(a),a.connect(o).connect(a),a.connect(s).connect(this.cueBus),r.start(n),r.stop(n+2.4)}click(e=1800,t=.05){if(!this.ctx)return;let n=this.ctx,r=n.currentTime,i=n.createOscillator();i.type=`square`,i.frequency.value=e;let a=n.createGain();a.gain.setValueAtTime(t,r),a.gain.exponentialRampToValueAtTime(1e-4,r+.045),i.connect(a).connect(this.cueBus),i.start(r),i.stop(r+.06)}ballast(e){if(!this.ctx||!this.noiseBuffer)return;let t=this.ctx,n=t.currentTime,r=t.createBufferSource();r.buffer=this.noiseBuffer,r.loop=!0;let i=t.createBiquadFilter();i.type=e?`highpass`:`lowpass`,i.frequency.value=e?900:340;let a=t.createGain();a.gain.setValueAtTime(1e-4,n),a.gain.exponentialRampToValueAtTime(e?.25:.18,n+.18),a.gain.exponentialRampToValueAtTime(1e-4,n+1.8),r.connect(i).connect(a).connect(this.cueBus),r.start(n),r.stop(n+1.9)}alarm(e){if(this.ctx){if(e&&!this.alarmNodes){let e=this.ctx,t=e.createOscillator();t.type=`sawtooth`,t.frequency.value=520;let n=e.createOscillator();n.type=`square`,n.frequency.value=1.6;let r=e.createGain();r.gain.value=140,n.connect(r).connect(t.frequency);let i=e.createGain();i.gain.value=.03;let a=e.createBiquadFilter();a.type=`lowpass`,a.frequency.value=1200,t.connect(a).connect(i).connect(this.cueBus),t.start(),n.start(),this.alarmNodes={osc:t,gain:i}}else if(!e&&this.alarmNodes){let{osc:e,gain:t}=this.alarmNodes,n=this.ctx.currentTime;t.gain.setTargetAtTime(0,n,.15),e.stop(n+.6),this.alarmNodes=null}}}dispose(){this.alarm(!1),this.ctx&&this.ctx.close(),this.ctx=null,this.started=!1}},eo=class{mode=`title`;orbitYaw=3.62;orbitPitch=.12;orbitRadius=34;chasePos=new E(0,8,-80);chaseLook=new E;lookYaw=0;lookPitch=0;titleTime=0;currentPos=new E(30,10,-80);currentLook=new E(0,0,-60);transition=1;transitionFromPos=new E;transitionFromLook=new E;desiredPos=new E;desiredLook=new E;helmSeat=new E(.55,1.38,18.4);setMode(e){e!==this.mode&&(this.transitionFromPos.copy(this.currentPos),this.transitionFromLook.copy(this.currentLook),this.transition=0,this.mode=e,e===`chase`&&this.chasePos.copy(this.currentPos))}cycleDriveMode(){let e=[`chase`,`orbit`,`helm`],t=e.indexOf(this.mode);this.setMode(e[(t+1)%e.length]??`chase`)}update(e,t,n,r,i){let a=t.speedKnots,o=t.forward.clone().setY(0).normalize(),s=new E(0,1,0);if(this.mode===`title`){this.titleTime+=n,this.orbitYaw+=n*.055;let e=t.position.clone().add(new E(0,2.6,0)),r=At(t.position.x+4,t.position.z,i,.8)*.6;this.desiredPos.set(e.x+Math.sin(this.orbitYaw)*43,7.2+Math.sin(this.titleTime*.11)*2.2+r,e.z+Math.cos(this.orbitYaw)*43),this.desiredLook.copy(e).add(new E(0,.4,0))}else if(this.mode===`chase`){let e=o.clone().setY(0).normalize(),r=new E(0,1,0).cross(e).normalize(),s=46+q(a,0,14)*1.2;this.desiredPos.copy(t.position).addScaledVector(e,-s).addScaledVector(r,6.5).add(new E(0,9.2+q(a,0,14)*.1,0)),t.depth>4.5&&(this.desiredPos.y=Math.min(this.desiredPos.y,-1.8)),this.desiredLook.copy(t.position).addScaledVector(e,10).add(new E(0,1.5,0));let c=1-Math.exp(-2.1*n);this.chasePos.lerp(this.desiredPos,c),this.chaseLook.lerp(this.desiredLook,1-Math.exp(-3.2*n)),this.desiredPos.copy(this.chasePos),this.desiredLook.copy(this.chaseLook),this.desiredPos.y+=Math.sin(i*.8)*.08}else if(this.mode===`orbit`){this.orbitYaw-=r.mouseDX*1.2,this.orbitPitch=q(this.orbitPitch+r.mouseDY*.7,-.5,.75),this.orbitRadius=q(this.orbitRadius+r.wheel*4,10,110);let e=t.position.clone().add(new E(0,2,0)),n=Math.cos(this.orbitPitch);this.desiredPos.set(e.x+Math.sin(this.orbitYaw)*this.orbitRadius*n,e.y+Math.sin(this.orbitPitch)*this.orbitRadius+4,e.z+Math.cos(this.orbitYaw)*this.orbitRadius*n),this.desiredPos.y=Math.max(this.desiredPos.y,-t.depth-.5+3),this.desiredLook.copy(e)}else if(this.mode===`helm`){let e=this.helmSeat.clone().applyMatrix4(t.group.matrixWorld);this.lookYaw=q(this.lookYaw-r.mouseDX,-2.3,2.3),this.lookPitch=q(this.lookPitch-r.mouseDY,-.6,.5),this.desiredPos.copy(e);let n=t.state.rpm;this.desiredPos.y+=Math.sin(i*43)*n*.0015+Math.sin(i*.6)*.008;let a=new E(0,0,1).applyAxisAngle(s,this.lookYaw).applyAxisAngle(new E(1,0,0),this.lookPitch);a.applyQuaternion(t.quaternion),this.desiredLook.copy(e).addScaledVector(a,5)}else if(this.mode===`photo`){this.orbitYaw-=r.mouseDX,this.orbitPitch=q(this.orbitPitch+r.mouseDY,-1.2,1.2);let e=t.position.clone();this.desiredPos.set(e.x+Math.sin(this.orbitYaw)*this.orbitRadius,e.y+Math.sin(this.orbitPitch)*this.orbitRadius,e.z+Math.cos(this.orbitYaw)*this.orbitRadius),this.desiredLook.copy(e)}else this.desiredPos.copy(this.currentPos),this.desiredLook.copy(this.currentLook);if(this.transition<1){this.transition=Math.min(1,this.transition+n/.8);let e=this.transition,t=e*e*(3-2*e);this.currentPos.lerpVectors(this.transitionFromPos,this.desiredPos,t),this.currentLook.lerpVectors(this.transitionFromLook,this.desiredLook,t)}else{let e=this.mode===`chase`?1:1-Math.exp(-9*n),t=this.mode===`chase`?1:1-Math.exp(-12*n);this.currentPos.lerp(this.desiredPos,e),this.currentLook.lerp(this.desiredLook,t)}if(e.position.copy(this.currentPos),e.lookAt(this.currentLook),this.mode===`chase`){let n=t.state.roll*.0016;e.rotateZ(n)}}snap(e,t,n=`walk`){this.mode=n,this.currentPos.copy(e),this.currentLook.copy(t),this.desiredPos.copy(e),this.desiredLook.copy(t),this.transition=1}},to={helm:[`Helm`,`W/S throttle · A/D rudder · arrows planes · C flood · Space blow`],dive:[`Dive station`,`Planes wheel · ballast board · guarded emergency blow`],periscope:[`Periscope well`,`Optics stowed and dogged for dive`],chart:[`Chart table`,`The Verglas bears 312°, 2.1 km · chart lamp lit`],captain:[`Captain's chair`,`Worn leather, repeater panel in the armrest`],radio:[`Radio room`,`HF tuned to the survey net · clock stopped at 04:12`],sonar:[`Sonar shack`,`Passive array live · waterfall crawling with biologics`],server:[`Server room`,`Survey racks · cold blue light behind glass`],battery_aisle:[`Battery aisle`,`120 lead-acid cells · watering caps and hydrometer`],wardroom:[`Wardroom`,`Oilcloth, paperback library, porthole on the shelf`],galley:[`Galley`,`Percolator on the gimbal · fiddle rails full`],captain_cabin:[`Captain's cabin`,`Bunk, brass lamp, drawer that never quite closes`],officer_cabin:[`Officer cabin`,`Fold-down sink · letters under the lamp`],lower_mess:[`Lower mess`,`The porthole is the only light down here`],berths:[`Crew berths`,`Six two-tier alcoves · curtains and photographs`],laundry:[`Laundry`,`Two washers · uniforms drying in the warm air`],engine:[`Diesel generator`,`12-cylinder turbo-diesel on rubber mounts`],switchboard:[`Switchboard`,`Dead-front panels · brass labels · amber meters`],workshop:[`Workshop`,`Lathe, drill press, vice with brass soft jaws`],machinery_escape:[`Escape trunk`,`Aft casing ladder · hand-painted MIND YOUR HEAD`],motor_room:[`Motor room`,`Two 1.6 MW DC motors · forced-air ducts`],battery_bay:[`Battery bay`,`Cells under the grating · watering manifold`],torpedo_control:[`Torpedo control`,`Survey drill racks · analogue repeaters`],sonar_blister:[`Sonar blister`,`Transducer backs · matte black window`],aft_tiller:[`Emergency tiller`,`Red manual tiller · depth gauge`],aft_escape:[`Aft escape`,`Casing hatch ladder up to the deck`]},no={helm:-.3,dive:-.34,periscope:.14,chart:-.52,captain:-.08,radio:-.1,sonar:-.12,server:-.1,wardroom:-.2,galley:-.26,captain_cabin:-.18,officer_cabin:-.18,lower_mess:-.16,berths:-.06,laundry:-.1,engine:-.3,switchboard:-.08,workshop:-.22,machinery_escape:.1,motor_room:-.12,battery_bay:-.14,torpedo_control:-.12,sonar_blister:.02,aft_tiller:-.12,aft_escape:.08},ro={helm:1,dive:.68,chart:.62,periscope:.5,captain:.12,radio:.16,sonar:.2,server:.22,wardroom:.3,galley:.5,captain_cabin:.2,officer_cabin:.2,lower_mess:.24,berths:.16,laundry:.16,engine:.55,switchboard:.2,workshop:.28,machinery_escape:.24,motor_room:.24,battery_bay:.2,torpedo_control:.24,sonar_blister:.2,aft_tiller:.2,aft_escape:.2},io=1.62,ao=.96,oo=.27,so=2.35,co=3.3,lo=class{group=new k;subGroup;loader=new Li;manifest=null;comps=new Map;boxes=[];floors=[];stations=[];ladders=[];doors=[];labels=new Map;adjacent=new Map;lights=[];lightComps=[];loadedFlag=!1;loadingPromise=null;active=!1;feet=new E(0,-.9,17.4);yaw=0;pitch=-.02;crouch=0;eyeOffset=io;bob=0;stepPhase=0;climb=null;focus=null;focusYaw=0;focusPitch=0;currentComp=`control`;nearLadder=null;nearStation=null;quality;footstep=null;interiorMats=new Set;hud={comp:`Control Room`,prompt:``,station:``,detail:``,deck:`Upper deck`};onModeChange=null;constructor(e,t){this.subGroup=e,this.quality=t,this.group.name=`Interior`,this.group.visible=!1,e.add(this.group)}get loaded(){return this.loadedFlag}get atHelm(){return this.active&&(this.focus?.name===`helm`||this.focus?.name===`dive`)}setQuality(e){this.quality=e}setFootstep(e){this.footstep=e}preload(){return this.loadedFlag?Promise.resolve():(this.loadingPromise||=this.load(),this.loadingPromise)}async load(){let e=await fetch(`./models/manifest_interior.json`);if(!e.ok)throw Error(`interior manifest ${e.status}`);let t=await e.json();this.manifest=t;for(let e of t.compartments)this.labels.set(e.id,{name:e.name,minZ:Math.min(e.range_gltf_z[0],e.range_gltf_z[1]),maxZ:Math.max(e.range_gltf_z[0],e.range_gltf_z[1])});for(let e of t.doors)if(e.between)for(let[t,n]of[[e.between[0],e.between[1]],[e.between[1],e.between[0]]])this.adjacent.has(t)||this.adjacent.set(t,new Set),this.adjacent.get(t).add(n);this.boxes=t.colliders.map(e=>({cx:e.center_gltf[0],cy:e.center_gltf[1],cz:e.center_gltf[2],hx:Math.abs(e.half_extents_gltf[0]),hy:Math.abs(e.half_extents_gltf[1]),hz:Math.abs(e.half_extents_gltf[2]),kind:e.kind})),this.floors=this.boxes.filter(e=>e.kind===`floor`).map(e=>({...e,top:e.cy+e.hy})),this.stations=t.stations.map(e=>({...e,pos:new E(e.position_gltf[0],e.position_gltf[1],e.position_gltf[2]),look:new E(e.look_gltf[0],e.look_gltf[1],e.look_gltf[2]).normalize()})),this.ladders=t.ladders.map(e=>({id:e.id,comp:e.comp,top:{deck:`upper`,pos:new E(e.top.position_gltf[0],e.top.position_gltf[1],e.top.position_gltf[2])},bottom:{deck:`lower`,pos:new E(e.bottom.position_gltf[0],e.bottom.position_gltf[1],e.bottom.position_gltf[2])}})),this.doors=t.doors,await Promise.all(t.compartments.map(async e=>{let t=(await this.loader.loadAsync(`./models/${e.file}`)).scene;t.name=`INT_${e.id}`,t.visible=!1,this.prepareMaterials(t),this.comps.set(e.id,t),this.group.add(t)})),this.buildLights();let n=this.group.getObjectByName(`INT_control_int_glass`);n&&(n.visible=!1),this.loadedFlag=!0,window.__ABYSSAL_INTERIOR_READY__=!0,console.info(`[interior] loaded ${t.compartments.length} compartments from manifest`)}prepareMaterials(e){e.traverse(e=>{let t=e;if(!t.isMesh)return;t.castShadow=!1,t.receiveShadow=!1;let n=Array.isArray(t.material)?t.material:[t.material];for(let e of n){let t=e;t&&t.isMeshStandardMaterial&&(t.envMapIntensity=.12,t.roughness=q(t.roughness,.18,.92),t.name===`int_emissive`&&(t.emissiveIntensity=1.15,t.toneMapped=!1),t.name===`int_glass`&&(t.transparent=!0,t.opacity=.14,t.side=0,t.depthWrite=!1,t.roughness=.08,t.metalness=.12),t.name===`int_paper`&&(t.color.set(`#978c73`),t.roughness=.9),t.name===`int_red`&&(t.color.set(`#5a1712`),t.emissive.set(`#240604`),t.emissiveIntensity=.4),t.name!==`int_emissive`&&!this.interiorMats.has(t)&&(this.interiorMats.add(t),this.addInteriorGrime(t)),t.needsUpdate=!0)}})}addInteriorGrime(e){e.onBeforeCompile=e=>{e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vIntPos;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vIntPos = position;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
          varying vec3 vIntPos;
          float intHash(vec3 p) {
            p = fract(p * 0.3183099 + 0.1);
            p *= 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
          }
          float intNoise(vec3 x) {
            vec3 i = floor(x);
            vec3 f = fract(x);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(mix(intHash(i), intHash(i + vec3(1,0,0)), f.x),
                  mix(intHash(i + vec3(0,1,0)), intHash(i + vec3(1,1,0)), f.x), f.y),
              mix(mix(intHash(i + vec3(0,0,1)), intHash(i + vec3(1,0,1)), f.x),
                  mix(intHash(i + vec3(0,1,1)), intHash(i + vec3(1,1,1)), f.x), f.y),
              f.z);
          }`).replace(`#include <color_fragment>`,`#include <color_fragment>
          float intY = vIntPos.y;
          float low = smoothstep(-3.34, -2.15, intY);
          float high = smoothstep(1.82, 0.95, intY);
          float ao = mix(0.58, 1.0, low) * mix(0.74, 1.0, high);
          float kick = smoothstep(-3.34, -3.02, intY) * (1.0 - smoothstep(-2.5, -2.1, intY));
          float grime = 0.90 + 0.15 * intNoise(vIntPos * 2.4)
                      + 0.06 * intNoise(vIntPos * 9.0);
          diffuseColor.rgb *= ao * grime * mix(1.0, 0.86, kick * 0.55);`)},e.customProgramCacheKey=()=>`interior-grime-v1-${e.name}`}buildLights(){let e=`#ffc98a`,t=(e,t,n,r,i,a,o)=>{let s=new Le(i,a,o,1.7);return s.position.set(t,n,r),s.castShadow=!1,this.group.add(s),this.lights.push(s),this.lightComps.push(e),s};t(`control`,-1.2,1.35,16.8,e,7.5,15),t(`control`,.4,1.25,11.6,`#ffd7ac`,6,13),t(`control`,-1.5,.2,16.6,`#6b7c78`,1.2,6),t(`living`,.4,1.3,4.2,e,7,14),t(`living`,1.8,1.25,-.4,`#ffc482`,6,13),t(`living`,.6,-.4,-3.4,`#ffb877`,4.5,12),t(`machinery`,.6,1.3,-13.4,`#d9f1ff`,7,15),t(`machinery`,-1.4,-.4,-15.2,`#b9d8e6`,5,12),t(`torpedo`,-1.4,1.3,24.2,`#e7f5ff`,7,16),t(`torpedo`,1.9,.9,26.4,`#ffd2a1`,3.5,9),t(`aft`,.2,1.15,-25.6,`#ff3b22`,2.5,10);let n=new ve(`#5f6f74`,.09);this.group.add(n),this.lights.push(n),this.lightComps.push(null);let r=new Me(`#cdd6d2`,`#221c15`,.34);r.position.set(0,.8,0),this.group.add(r),this.lights.push(r),this.lightComps.push(null)}async enter(){if(!this.loadedFlag)try{await this.preload()}catch(e){return console.error(`[interior] failed to load`,e),!1}return this.active=!0,this.group.visible=!0,this.climb=null,this.focus=null,this.feet.set(-.6,-.9,8.55),this.yaw=.06,this.pitch=-.02,this.eyeOffset=io,this.crouch=0,this.updateCompartment(),this.applyVisibility(),this.onModeChange?.(!0),!0}exit(){this.active&&(this.active=!1,this.group.visible=!1,this.focus=null,this.climb=null,this.hud.prompt=``,this.hud.station=``,this.hud.detail=``,this.onModeChange?.(!1))}update(e,t,n){if(!this.active)return;e=Math.min(e,.05),this.focus?this.updateFocus(e,n):this.climb?this.updateClimb(e):this.updateWalk(e,n),this.updateHud(),this.applyVisibility();let r=this.eyeLocal(this.feet),i=new P().setFromEuler(new Ye(this.pitch,this.yaw+Math.PI,0,`YXZ`)),a=r.clone().applyQuaternion(this.subGroup.quaternion).add(this.subGroup.position),o=this.subGroup.quaternion.clone().multiply(i);t.position.copy(a),t.quaternion.copy(o)}eyeLocal(e){let t=e.clone();return t.y+=this.eyeOffset+this.bob,t}updateWalk(e,t){this.yaw-=t.mouseDX,this.pitch=q(this.pitch-t.mouseDY,-1.15,1.15);let n=+!!this.nearDoor();this.crouch+=(n-this.crouch)*(1-Math.exp(-9*e));let r=T.lerp(io,ao,this.crouch);this.eyeOffset+=(r-this.eyeOffset)*(1-Math.exp(-12*e));let i=new E(Math.sin(this.yaw),0,Math.cos(this.yaw)),a=new E(-Math.cos(this.yaw),0,Math.sin(this.yaw)),o=new E;if(t.down(`KeyW`)&&o.add(i),t.down(`KeyS`)&&o.sub(i),t.down(`KeyD`)&&o.add(a),t.down(`KeyA`)&&o.sub(a),o.lengthSq()>0){o.normalize();let n=t.down(`ShiftLeft`)||t.down(`ShiftRight`),r=(this.crouch>.4?so*.62:n?co:so)*e;this.feet.x+=o.x*r,this.resolveAxis(`x`),this.feet.z+=o.z*r,this.resolveAxis(`z`),this.stepPhase+=r*2.6,this.bob=Math.sin(this.stepPhase)*.022*(this.crouch>.4?.5:1),this.footstep&&Math.sin(this.stepPhase)>.96&&this.footstep(.35)}else this.bob*=Math.exp(-8*e);let s=-1/0;for(let e of this.floors)Math.abs(this.feet.x-e.cx)>e.hx+.12||Math.abs(this.feet.z-e.cz)>e.hz+.12||e.top>this.feet.y+.35||e.top<this.feet.y-.5||e.top>s&&(s=e.top);s>-1/0&&(this.feet.y=s),this.nearLadder=null;let c=.95;for(let e of this.ladders)for(let t of[e.top,e.bottom]){let n=Math.hypot(this.feet.x-t.pos.x,this.feet.z-t.pos.z)+Math.abs(this.feet.y-t.pos.y)*.4;if(n<c){c=n;let r=t===e.top?e.bottom:e.top;this.nearLadder={ladder:e,to:r}}}this.nearStation=null;let l=1.65,u=this.feet.y+this.eyeOffset;for(let e of this.stations){let t=Math.hypot(this.feet.x-e.pos.x,this.feet.z-e.pos.z);t<l&&Math.abs(u-e.pos.y)<1.25&&(l=t,this.nearStation=e)}t.consumePressed(`KeyE`)&&(this.nearStation?this.beginFocus(this.nearStation):this.nearLadder&&this.beginClimb(this.nearLadder.to)),this.updateCompartment()}nearDoor(){if(this.climb)return!1;let e=this.feet.y>-1.6;for(let t of this.doors)if(t.deck&&t.deck===`upper`===e&&Math.abs(this.feet.z-t.center_gltf[2])<.85)return!0;return!1}resolveAxis(e){let t=this.feet.y,n=t+this.eyeOffset-.03;for(let r of this.boxes){if(!this.canBlock(r))continue;let i=r.cy-r.hy;if(r.cy+r.hy<t+.14||i>n)continue;let a=r.cx-r.hx-oo,o=r.cx+r.hx+oo,s=r.cz-r.hz-oo,c=r.cz+r.hz+oo;this.feet.x<=a||this.feet.x>=o||this.feet.z<=s||this.feet.z>=c||(e===`x`?this.feet.x=this.feet.x-a<o-this.feet.x?a:o:this.feet.z=this.feet.z-s<c-this.feet.z?s:c)}}canBlock(e){return!(e.kind===`floor`||e.kind===`ladder`||this.doorPassage(e))}doorPassage(e){if(this.crouch<.55||Math.abs(e.hz)>.45)return!1;for(let t of this.doors){if(!t.deck)continue;let n=this.feet.y>-1.6;if(t.deck===`upper`!==n||Math.abs(this.feet.z-t.center_gltf[2])>.9||Math.abs(e.cz-t.center_gltf[2])>.35)continue;let r=(t.width_m??1.55)*.5-oo*.4;if(!(Math.abs(this.feet.x-t.center_gltf[0])>r))return!0}return!1}beginClimb(e){let t=this.feet.clone();this.climb={from:t,to:e.pos.clone(),t:0,dur:1.25},this.eyeOffset=1.35,this.yaw=Math.atan2(e.pos.x-t.x,e.pos.z-t.z)}updateClimb(e){if(!this.climb)return;this.climb.t+=e;let t=q(this.climb.t/this.climb.dur,0,1),n=t*t*(3-2*t);this.feet.x=T.lerp(this.climb.from.x,this.climb.to.x,n),this.feet.y=T.lerp(this.climb.from.y,this.climb.to.y,n),this.feet.z=T.lerp(this.climb.from.z,this.climb.to.z,n),this.eyeOffset=T.lerp(1.35,io,n),this.bob=Math.sin(this.climb.t*9)*.012,t>=1&&(this.feet.copy(this.climb.to),this.feet.y=this.climb.to.y,this.eyeOffset=io,this.bob=0,this.climb=null,this.updateCompartment())}beginFocus(e){this.focus=e,this.focusYaw=0,this.focusPitch=0;let t=Math.atan2(e.look.x,e.look.z);this.yaw=t,this.pitch=Math.asin(q(e.look.y,-1,1))+(no[e.name]??0);let n=ro[e.name]??0;this.feet.set(e.pos.x-e.look.x*n,e.pos.y-e.eye_height_m,e.pos.z-e.look.z*n),this.eyeOffset=e.eye_height_m,this.bob=0,this.hud.station=to[e.name]?.[0]??e.name,this.hud.detail=to[e.name]?.[1]??``}updateFocus(e,t){let n=this.focus;this.focusYaw=q(this.focusYaw-t.mouseDX,-1.05,1.05),this.focusPitch=q(this.focusPitch-t.mouseDY,-.55,.55),this.yaw=Math.atan2(n.look.x,n.look.z)+this.focusYaw,this.pitch=Math.asin(q(n.look.y,-1,1))+(no[n.name]??0)+this.focusPitch;let r=ro[n.name]??0;this.feet.set(n.pos.x-n.look.x*r,n.pos.y-n.eye_height_m,n.pos.z-n.look.z*r),this.eyeOffset=n.eye_height_m,this.bob=0,t.consumePressed(`KeyE`)&&(this.focus=null,this.hud.station=``,this.hud.detail=``,this.yaw=Math.atan2(n.look.x,n.look.z),this.pitch=0,this.feet.set(n.pos.x,n.pos.y-io,n.pos.z),this.feet.x-=n.look.x*.8,this.feet.z-=n.look.z*.8,this.eyeOffset=io),this.updateCompartment()}updateCompartment(){for(let[e,t]of this.labels)if(this.feet.z>=t.minZ-.4&&this.feet.z<=t.maxZ+.4){this.currentComp=e,this.hud.comp=t.name,this.hud.deck=this.feet.y<-1.6?`Lower deck`:`Upper deck`;break}}applyVisibility(){if(!this.active)return;let e=new Set([this.currentComp]),t=this.adjacent.get(this.currentComp);if(t)for(let n of t)e.add(n);for(let[t,n]of this.comps)n.visible=e.has(t);for(let e=0;e<this.lights.length;e++){let t=this.lightComps[e];this.lights[e].visible=!t||t===this.currentComp}}updateHud(){this.focus?this.hud.prompt=`E — step back`:this.climb?this.hud.prompt=`Climbing…`:this.nearStation?this.hud.prompt=`E — ${to[this.nearStation.name]?.[0]??this.nearStation.name}`:this.nearLadder?this.hud.prompt=`E — climb ${this.nearLadder.to.deck===`upper`?`up`:`down`}`:this.hud.prompt=``}get currentCompartment(){return this.currentComp}dispose(){this.group.traverse(e=>{let t=e;t.geometry&&t.geometry.dispose();let n=Array.isArray(t.material)?t.material:[t.material];for(let e of n)e?.dispose?.()}),this.group.removeFromParent()}},uo=document.getElementById(`app`),fo=document.getElementById(`boot`),po=document.getElementById(`boot-bar`),mo=document.getElementById(`boot-label`);function ho(e,t){po.style.width=`${Math.round(e*100)}%`,mo.textContent=t}ho(.08,`Starting the plant`);var go=new xt(`high`),J=new _t(uo,go.settings);ho(.24,`Fitting out the boat`);var Y=wt,_o=J.scene,X=J.camera,vo=new Et(Y);_o.add(vo.mesh),ho(.34,`Painting the sky`);var yo=vo.bakeEnvironment(J.renderer);_o.environment=yo,_o.environmentIntensity=.72;var bo=new Pt(_o,Y,yo),xo=new Ot(Y);_o.add(xo.group);var So=new Cn(Y);_o.add(So.group);var Co=new dr(Y,So);_o.add(Co.group);var wo=new mr(So);_o.add(wo.group),ho(.46,`Sounding the shelf`);var To=new Pi;To.init({uniforms:Y,getHeight:(e,t)=>So.getHeight(e,t),scene:_o}),ho(.56,`Seeding the water column`);var Eo=new $a,Z=new Za(Y);Z.teleport(0,.4,-60,24),_o.add(Z.group),Ia(Co.group,Y),Ia(wo.group,Y),Z.whenLoaded().then(()=>{Z.setLights(qo,Ko,Go),Z.usingBlenderArt&&ns(`RV Erebus exterior loaded`)});var Q=new lo(Z.group,go.settings);Q.preload().catch(e=>console.warn(`[interior] preload failed`,e)),ho(.68,`Loading survey charts`);var Do=new eo,$=new vt(uo,{onLockChange:e=>{!e&&Uo&&!Wo&&rs(!0)}}),Oo=document.createElement(`div`);Oo.innerHTML=`
  <div id="title">
    <div class="kicker">Kermadec Survey · 05:52 local · sea state 3</div>
    <h1>ABYSSAL</h1>
    <div class="sub">RV Erebus · deep ocean research submarine</div>
    <div class="menu">
      <button id="begin">Begin expedition <small>Enter</small></button>
      <button id="yard-btn">Design lab <small>Yard</small></button>
      <button id="controls-btn">Controls <small>?</small></button>
      <button id="about-btn">The boat <small>Info</small></button>
    </div>
    <div class="foot"><b>60 FPS target</b><br/>Apple M2 · WebGL2</div>
  </div>
  <div id="hud">
    <div class="hud-corner hud-tl">
      <div class="hud-readout"><span class="label">Depth</span><span class="value" id="hud-depth">0.0<em>m</em></span></div>
      <div class="hud-readout"><span class="label">Speed</span><span class="value" id="hud-speed">0.0<em>kn</em></span></div>
      <div class="hud-readout"><span class="label">Ballast</span><span class="value" id="hud-ballast">10<em>%</em></span><div class="hud-bar"><i id="hud-ballast-bar"></i></div></div>
    </div>
    <div id="heading-strip"><span>HDG</span><span class="deg" id="hud-heading">024°</span><span class="card" id="hud-cardinal">NNE</span><span class="auto" id="hud-auto">AUTOPILOT</span></div>
    <div class="hud-corner hud-tr">
      <div class="hud-system"><span class="dot" id="dot-flood"></span>Floodlights</div>
      <div class="hud-system"><span class="dot on" id="dot-interior"></span>Interior</div>
      <div class="hud-system"><span class="dot" id="dot-red"></span>Night mode</div>
      <div class="hud-system"><span class="dot on"></span>Telemetry</div>
    </div>
    <div id="prompt"></div>
    <div id="mode-label">CHASE CAMERA · TAB TO CYCLE</div>
  </div>
  <div id="pause">
    <div class="panel">
      <h2>All stop.</h2>
      <p>Esc to resume · the boat is holding station</p>
      <button id="resume">Resume expedition</button>
    </div>
  </div>
  <div id="interior-hud">
    <div class="ih-top"><span id="ih-comp">CONTROL ROOM</span><span id="ih-deck">UPPER DECK</span></div>
    <div id="ih-prompt"></div>
    <div id="ih-card"><h3></h3><p></p></div>
  </div>
  <div id="toast"></div>
  <div id="stats"></div>
`,uo.appendChild(Oo);var ko=document.getElementById(`title`),Ao=document.getElementById(`hud`),jo=document.getElementById(`pause`),Mo=document.getElementById(`prompt`),No=document.getElementById(`mode-label`),Po=document.getElementById(`toast`),Fo=document.getElementById(`stats`),Io=document.getElementById(`interior-hud`),Lo=document.getElementById(`ih-comp`),Ro=document.getElementById(`ih-deck`),zo=document.getElementById(`ih-prompt`),Bo=document.getElementById(`ih-card`),Vo=Bo.querySelector(`h3`),Ho=Bo.querySelector(`p`),Uo=!1,Wo=!1,Go=!1,Ko=!0,qo=!1,Jo=0,Yo=9,Xo=0,Zo=0,Qo=0,$o=0,es=new URLSearchParams(location.search).has(`stats`),ts=null;function ns(e,t=3200){Po.textContent=e,Po.classList.add(`visible`),Jo=t/1e3}function rs(e){Uo&&(Wo=e,jo.classList.toggle(`visible`,e),$.setEnabled(!e),e?$.releaseLock():$.requestLock(),Eo.setPaused(e))}var is=!1;async function as(){if(is)return;if(Q.active){Q.exit(),xs(`chase`);return}is=!0,Q.loaded||ns(`Fitting out the pressure hull…`,6e3);let e=await Q.enter();is=!1,e?(xs(`walk`),No.textContent=`ON FOOT · E INTERACT · I EXIT`,ns(`Inside the pressure hull. Walk, climb, look around.`,3400),$.requestLock()):ns(`Interior failed to load — check the console`,4e3)}Q.onModeChange=e=>{Io.classList.toggle(`visible`,e),document.body.classList.toggle(`interior-walk`,e),e||(Bo.classList.remove(`visible`),zo.textContent=``)},Q.setFootstep(e=>Eo.click(150,e*.22));function os(e){$.down(`KeyW`)&&(Zo+=e*.55),$.down(`KeyS`)&&(Zo-=e*.75),Zo=q(Zo,-.35,1),($.down(`ShiftLeft`)||$.down(`ShiftRight`))&&(Zo=Math.min(1,Zo+e*.5));let t=+!!$.down(`KeyD`)-!!$.down(`KeyA`);Qo+=(t-Qo)*(1-Math.exp(-4*e));let n=+!!$.down(`ArrowDown`)-!!$.down(`ArrowUp`);$o+=(n-$o)*(1-Math.exp(-3.2*e)),Z.setHelm({throttle:Zo,rudder:Qo,planes:$o,ballastFlood:$.down(`KeyC`),ballastBlow:$.down(`Space`)})}function ss(){Uo||(Uo=!0,fo.classList.add(`hide`),ko.classList.add(`hidden`),Ao.classList.add(`visible`),setTimeout(()=>ko.style.display=`none`,650),Do.setMode(`chase`),Z.setBallast(.5),Eo.init(),Mo.innerHTML=`<kbd>W</kbd> throttle &nbsp; <kbd>A</kbd><kbd>D</kbd> rudder &nbsp; <kbd>SPACE</kbd> blow &nbsp; <kbd>C</kbd> flood &nbsp; <kbd>I</kbd> interior &nbsp; <kbd>TAB</kbd> camera`,Mo.classList.add(`visible`),Yo=12,ns(`Cleared to dive. All hands, stations.`,4200))}document.getElementById(`begin`).addEventListener(`click`,ss),document.getElementById(`yard-btn`).addEventListener(`click`,()=>{location.hash=`#/yard`}),document.getElementById(`controls-btn`).addEventListener(`click`,()=>{ns(`WASD helm · arrows planes · Space blow · C flood · L lights · I interior · E interact · Tab camera`,7e3)}),document.getElementById(`about-btn`).addEventListener(`click`,()=>{ns(`RV Erebus · 64 m · 1,860 t · test depth 650 m · diesel-electric`,5200)}),document.getElementById(`resume`).addEventListener(`click`,()=>rs(!1)),window.addEventListener(`keydown`,e=>{e.code===`Enter`&&!Uo&&ss(),e.code===`Escape`&&Uo&&rs(!Wo),e.code===`Backquote`&&(es=!es,Fo.classList.toggle(`visible`,es))});var cs=performance.now(),ls=60,us=0,ds=!1,fs=0,ps=new N(`#93a9ad`),ms=new N(`#06131c`),hs=new N(`#0a2d35`),gs=new N,_s=new N(`#05080a`),vs=new N,ys=new N,bs=new s(ps.getHex(),65e-5);_o.fog=bs;function xs(e){Do.setMode(e),No.textContent=`${{title:`TITLE`,chase:`CHASE CAMERA`,orbit:`ORBIT CAMERA`,helm:`HELM`,walk:`ON FOOT`,photo:`PHOTO MODE`}[e]} · TAB TO CYCLE`,Mo.classList.remove(`visible`)}function Ss(e){if(Uo&&!Wo){if($.consumePressed(`KeyI`))as();else if(Q.active)Q.atHelm&&os(e);else{if(os(e),$.consumePressed(`Tab`)){let e=[`chase`,`orbit`];xs(e[(e.indexOf(Do.mode)+1)%e.length]??`chase`),Do.mode===`orbit`&&ns(`Drag to orbit · scroll to pull back`,2600)}$.consumePressed(`KeyL`)&&(qo=!qo,Z.setLights(qo,Ko,Go),So.setFloodlights(qo),To.setFloodlights(+!!qo),document.getElementById(`dot-flood`).classList.toggle(`on`,qo),ns(qo?`Floodlights on`:`Floodlights off`,1200)),$.consumePressed(`KeyK`)&&(Ko=!Ko,Z.setLights(qo,Ko,Go),document.getElementById(`dot-interior`).classList.toggle(`on`,Ko),ns(Ko?`Interior lighting on`:`Interior lighting off`,1200)),$.consumePressed(`KeyN`)&&(Go=!Go,Z.setLights(qo,Ko,Go),document.getElementById(`dot-red`).classList.toggle(`on`,Go),document.body.classList.toggle(`night-red`,Go),ns(Go?`Red night lighting`:`White lighting`,1200)),$.consumePressed(`KeyG`)&&(Z.state.autoDepth===null?(Z.setAutoDepth(Math.max(4,Z.state.depth)),ns(`Autopilot holding ${Z.state.depth.toFixed(0)} m`,1800)):(Z.setAutoDepth(null),ns(`Autopilot depth disengaged`,1500)),document.getElementById(`hud-auto`).classList.toggle(`on`,Z.state.autoDepth!==null)),$.consumePressed(`KeyH`)&&(Z.state.autoHeading===null?(Z.setAutoHeading(Wa(Z.state.heading)),ns(`Autopilot heading ${Wa(Z.state.heading).toFixed(0)}°`,1800)):(Z.setAutoHeading(null),ns(`Autopilot heading disengaged`,1500)))}}}function Cs(e){if(us+=e,us<.1)return;us=0;let t=Z.state;document.getElementById(`hud-depth`).innerHTML=`${Math.max(0,t.depth).toFixed(1)}<em>m</em>`,document.getElementById(`hud-speed`).innerHTML=`${t.speedKnots.toFixed(1)}<em>kn</em>`,document.getElementById(`hud-ballast`).innerHTML=`${Math.round(t.ballast*100)}<em>%</em>`,document.getElementById(`hud-ballast-bar`).style.width=`${Math.round(t.ballast*100)}%`,document.getElementById(`hud-heading`).textContent=`${Math.round(Wa(t.heading)).toString().padStart(3,`0`)}°`;let n=[`N`,`NNE`,`NE`,`ENE`,`E`,`ESE`,`SE`,`SSE`,`S`,`SSW`,`SW`,`WSW`,`W`,`WNW`,`NW`,`NNW`];if(document.getElementById(`hud-cardinal`).textContent=n[Math.round(Wa(t.heading)/22.5)%16],document.getElementById(`hud-auto`).classList.toggle(`on`,t.autoDepth!==null||t.autoHeading!==null),Q.active){let e=Q.hud;Lo.textContent!==e.comp&&(Lo.textContent=e.comp),Ro.textContent!==e.deck.toUpperCase()&&(Ro.textContent=e.deck.toUpperCase()),zo.textContent!==e.prompt&&(zo.textContent=e.prompt);let t=!!e.station;Bo.classList.toggle(`visible`,t),t&&(Vo.textContent!==e.station&&(Vo.textContent=e.station),Ho.textContent!==e.detail&&(Ho.textContent=e.detail))}Yo>0&&(Yo-=us+.1,Yo<=0&&Mo.classList.remove(`visible`))}function ws(){if(!es)return;let e=J.renderer.info,t=go.settings,n=ls.toFixed(0);Fo.textContent=`ABYSSAL / ${t.tier.toUpperCase()} / scale ${t.renderScale.toFixed(2)}\nfps ${n}  draws ${e.render.calls}  tris ${(e.render.triangles/1e6).toFixed(2)}M\ndepth ${Z.state.depth.toFixed(1)}m  spd ${Z.state.speedKnots.toFixed(1)}kn  hdg ${Z.state.heading.toFixed(0)}°\nmode ${Do.mode}${Q.active?` / ${Q.currentCompartment}`:``}  ballast ${(Z.state.ballast*100).toFixed(0)}%  camera y ${X.position.y.toFixed(1)}`}go.onChange=e=>{J.applyQuality(e),xo.setQuality(e.renderScale<1),So.setQuality(e),Co.setQuality(e),wo.setQuality(e),To.setQuality(e),Q.setQuality(e)};function Ts(e,t=!0){if(e>0&&(Z.update(e,Xo),Z.physics.resolveGround((e,t)=>So.getHeight(e,t)),bo.update(Z.position,Z.depth>1.5,Xo),So.update({dt:e,camera:X})),xo.update(X),vo.update(X),Q.active)Q.update(e,X,$);else if(ts)X.position.copy(ts.pos),X.lookAt(ts.look);else if(Do.update(X,Z,Math.min(e,.05),$,Xo),Do.mode===`chase`||Do.mode===`orbit`||Do.mode===`title`){let e=So.getHeight(X.position.x,X.position.z)+1.4;X.position.y<e&&(X.position.y=e)}let n=X.position.y<.15;if(n&&(bo.fill.position.copy(X.position),bo.fill.position.y+=14,bo.fill.position.x+=9,bo.fill.position.z-=6),Y.uUnderwater.value=+!!n,Y.uCameraDepth.value=Math.max(0,-X.position.y),Y.uFogDensity.value=n?.005+Math.min(.006,Y.uCameraDepth.value*12e-6):5e-4,vo.mesh.visible=!n,xo.horizon.visible=!n,J.setUnderwater(n,Math.max(0,-X.position.y)),J.post.setInterior(Q.active),bo.setInterior(Q.active),_o.environmentIntensity=Q.active?.16:n?.5:.72,n){let e=q(-X.position.y/520,0,1);gs.copy(hs).lerp(ms,e),J.renderer.setClearColor(_s,1),bs.color.copy(gs),bs.density=1e-5,vs.copy(Y.uScatter.value).multiplyScalar(.52),ys.copy(Y.uWaterDeep.value).multiplyScalar(.95),vs.lerp(ys,q(-X.position.y/300,0,1)),xo.backdropMaterial.uniforms.uColor.value.copy(vs),xo.backdrop.visible=!0}else J.renderer.setClearColor(_s,1),bs.color.copy(ps),bs.density=65e-5,xo.backdrop.visible=!1;if(J.post.setTime(Xo),To.update({time:Xo,dt:e,camera:X,sub:Z,underwater:n&&!Q.active,quality:go.settings}),t){let t=Z.state;Eo.update(e,{throttle:Zo,rpm:t.rpm,speedKnots:t.speedKnots,depth:Math.max(0,t.depth),underwater:n})}}function Es(){requestAnimationFrame(Es);let e=performance.now(),t=Math.min((e-cs)/1e3,.1);cs=e,t>5e-4&&(ls=ls*.92+1/t*.08);let n=Wo?0:t;Xo+=n,Y.uTime.value=Xo,Y.uWaveTime.value=Xo,Ss(t),Ts(n),ds||ho(.9,`Compiling shaders`),J.render(t),fs++,!ds&&fs>=2&&(ds=!0,ho(1,`Ready`),setTimeout(()=>fo.classList.add(`hide`),300),window.__ABYSSAL_READY__=!0),go.sample(t*1e3),Cs(t),ws(),$.endFrame(),Jo>0&&(Jo-=t,Jo<=0&&Po.classList.remove(`visible`))}window.__ABYSSAL__={THREE:Ae,engine:J,scene:_o,camera:X,sub:Z,interior:Q,director:Do,uniforms:Y,terrain:So,landmarks:Co,rocks:wo,life:To,audio:Eo,probe:()=>{let e=new de(32,32,{type:tt}),t=J.renderer.getRenderTarget();J.renderer.setRenderTarget(e),J.renderer.render(_o,X);let n=new Uint8Array(4096);J.renderer.readRenderTargetPixels(e,0,0,32,32,n),J.renderer.setRenderTarget(t),e.dispose();let r=0,i=0,a=0,o=0,s=[];for(let e=0;e<1024;e++){let t=n[e*4],c=n[e*4+1],l=n[e*4+2];r+=t,i+=c,a+=l,t>240&&c>240&&l>240&&o++,e%16==0&&s.push(`${t},${c},${l}`)}let c=1024;return{avg:[Math.round(r/c),Math.round(i/c),Math.round(a/c)],whitePct:Math.round(o/c*100),row0:s.slice(0,4).join(` | `),fog:_o.fog?_o.fog.color.getHexString():null,clear:J.renderer.getClearColor(new N).getHexString(),camY:+X.position.y.toFixed(2),objects:_o.children.map(e=>`${e.name||e.type}${e.visible?``:`(off)`}`)}},setMode:e=>xs(e),teleport:(e,t,n,r=0)=>Z.teleport(e,t,n,r),setStarted:()=>ss(),toggleInterior:()=>void as(),setPaused:rs,setFreeCamera:(e,t)=>{ts={pos:new E(e[0],e[1],e[2]),look:new E(t[0],t[1],t[2])},Uo||ss()},clearFreeCamera:()=>{ts=null},simulate:(e,t=1/60)=>{let n=Math.max(1,Math.min(9e3,Math.ceil(e/t)));for(let e=0;e<n;e++)Xo+=t,Y.uTime.value=Xo,Y.uWaveTime.value=Xo,Uo&&!Q.active&&os(t),Ts(t,!1),$.endFrame();return J.post.setTime(Xo),J.render(t),{time:+Xo.toFixed(2),cam:X.position.toArray().map(e=>+e.toFixed(1)),sub:Z.position.toArray().map(e=>+e.toFixed(1)),state:Z.state}},quality:go},Es();