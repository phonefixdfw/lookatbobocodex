import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const sources={
  cat:new URL('../assets/models/tuxedo-cat.glb',import.meta.url),
  sofa:new URL('../assets/models/beige-sofa.glb',import.meta.url),
  diningTable:new URL('../assets/models/oak-table.glb',import.meta.url),
  media:new URL('../assets/models/tv-stand.glb',import.meta.url),
  floorLamp:new URL('../assets/models/floor-lamp.glb',import.meta.url),
  bed:new URL('../assets/models/queen-bed.glb',import.meta.url),
};

function prepare(root){
  root.traverse(object=>{
    if(!object.isMesh)return;
    object.castShadow=true;
    object.receiveShadow=true;
    object.frustumCulled=true;
    if(Array.isArray(object.material)){
      for(const material of object.material)material.needsUpdate=true;
    }else if(object.material){
      object.material.needsUpdate=true;
    }
  });
  root.updateMatrixWorld(true);
  return root;
}

export async function loadModelLibrary(){
  const loader=new GLTFLoader();
  const loaded=await Promise.all(Object.entries(sources).map(async([name,url])=>{
    try{
      const gltf=await loader.loadAsync(url.href);
      return [name,prepare(gltf.scene)];
    }catch(error){
      console.warn('Bobo model unavailable',name,error);
      return [name,null];
    }
  }));
  return Object.fromEntries(loaded);
}

export function cloneModel(template){
  return template?.clone(true)??null;
}

export function boundsOf(root){
  root.updateMatrixWorld(true);
  return new T.Box3().setFromObject(root);
}
