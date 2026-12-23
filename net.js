/* Bağlantı kodu files klasöründe durur, buradan yüklenir */
document.write('<script src="files/net.js"><\/script><script>LinkNet.load=function(){return this.lib||(this.lib=new Promise((ok,no)=>{const s=document.createElement("script");s.src="files/peerjs.min.js";s.onload=ok;s.onerror=()=>{this.lib=null;no(new Error("lib"))};document.head.append(s)}))}<\/script>');
