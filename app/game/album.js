let database;

function openAlbum(){
  if(!database)database=new Promise((resolve,reject)=>{
    const request=indexedDB.open('look-at-bobo-album',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('photos',{autoIncrement:true});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  }).catch(error=>{database=null;throw error;});
  return database;
}

export function snapshot(world){
  const photo=document.createElement('canvas');
  const landscape=world.width>=world.height;
  const scale=Math.min(1,(landscape?400:300)/world.width,(landscape?300:400)/world.height);
  photo.width=Math.max(1,Math.round(world.width*scale));
  photo.height=Math.max(1,Math.round(world.height*scale));
  photo.getContext('2d').drawImage(world,0,0,photo.width,photo.height);
  return photo;
}

export async function savePhoto(photo,caption){
  const blob=await new Promise(resolve=>photo.toBlob(resolve,'image/jpeg',.78));
  if(!blob)throw Error('Photo unavailable');
  const db=await openAlbum();
  await new Promise((resolve,reject)=>{
    const tx=db.transaction('photos','readwrite');
    tx.objectStore('photos').add({blob,caption});
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(tx.error);
  });
}

export async function recentPhotos(before){
  const db=await openAlbum();
  return new Promise((resolve,reject)=>{
    const photos=[];
    const store=db.transaction('photos').objectStore('photos');
    const request=store.openCursor(before?IDBKeyRange.upperBound(before,true):null,'prev');
    request.onsuccess=()=>{
      const cursor=request.result;
      if(cursor && photos.length<12){
        photos.push({...cursor.value,key:cursor.key});cursor.continue();
      }else resolve({photos,more:Boolean(cursor)});
    };
    request.onerror=()=>reject(request.error);
  });
}
