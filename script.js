const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const popup = document.getElementById("popup");
const inputName = document.getElementById("inputName");
const create = document.getElementById("create");

const popupDistric = document.getElementById("popupDistric");
const penghubung = document.getElementById("penghubung");
const confrim = document.getElementById("confrim");

//membuat 5 fungsi tombol 
const save = document.getElementById("export");
const route = document.getElementById("route");
const BtbLink = document.getElementById("link");
const remove = document.getElementById("remove");
const reset = document.getElementById("reset");

let nodes = [];
let edges = [];

let officeX = 0;
let officeY = 0;
let slice = 1;
let radius = 25;

let mode = "NORMAL";
let start = new Set();
let end = new Set();

let selectedId = null;
let pandingId = null;
let panding = {x:0,y:0};

let isDragNode = false;
let isPanning = false;
let dragStartX = 0;
let dragStartY = 0;

function drawCanvas(){
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    draw();
}

function draw(c = canvas.width , r = canvas.height){
    render(c,r);
    
    ctx.save();
    ctx.translate(officeX,officeY);
    ctx.scale(slice,slice);

    edges.forEach((edge,idx)=>{
        const h1 = nodes.find(h =>h.id === edge.from);
        const h2 = nodes.find(h =>h.id === edge.to);
        if(!h1 || !h2) return;

        const isHiglind = end.has(idx);

        ctx.beginPath();
        ctx.moveTo(h1.x , h1.y);
        ctx.lineTo(h2.x , h2.y);
        ctx.strokeStyle = isHiglind ? "blue" : "black";
        ctx.lineWidth = isHiglind ? 3 : 2;
        ctx.stroke();

        const midx = (h1.x + h2.x) / 2;
        const midY = (h1.y + h2.y) / 2;
        
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(midx -14, midY -10,20,28);
        
        ctx.fillStyle = isHiglind ? "blue" : "black";
        ctx.font = "bold 50px";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(edge.weight , midx , midY);
    });

    nodes.forEach(node=>{
        const isSelcted = node.id === selectedId;
        const isHeight = start.has(node.id);
        const active = isSelcted || isHeight;

        ctx.beginPath();
        ctx.fillStyle = "#ffffff";
        ctx.arc(node.x , node.y , radius , 0 , Math.PI *2);
        ctx.fill();

        ctx.strokeStyle = active ? "blue" : "black";
        ctx.lineWidth = active ? 3 : 1.5
        ctx.stroke();

        ctx.fillStyle = active ? "blue" : "black";
        ctx.font = "bold 20px";
        ctx.textAlign = "center";
        ctx.fillText(node.label , node.x , node.y);
    });

    ctx.restore();
}

function loadRect(){
    const saved = localStorage.getItem("nodes dan edges");
    if(saved){
        try{
            const pared = JSON.parse(saved);
            nodes = pared.nodes || [];
            edges = pared.edges || [];
        }
        catch(e){
            console.error("gagal masuk data",e);
        }
    }
}

function render(){
    const c = canvas.width;
    const r = canvas.height;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0,0,c,r)

    ctx.fillStyle = "#ffffff";
    ctx.lineWidth = 0.5;
    ctx.beginPath();

    const gride = 25 * slice;
    const startX = officeX % gride;
    const startY = officeY % gride;

    for(let x = startX ; x < c ; x+= gride){
        ctx.moveTo(x,0);
        ctx.lineTo(x,r);
    }

    for(let y = startY ; y < r ; y+= gride){
        ctx.moveTo(0,y);
        ctx.lineTo(c,y);
    }
    ctx.stroke();
}

canvas.addEventListener("dblclick",(e)=>{
    closepopup();
    const word = screenWord(e.clientX , e.clientY);
    panding = word;

    popup.style.left = `${Math.min(e.clientX,window.innerWidth -100)}px`;
    popup.style.top = `${Math.min(e.clientY,window.innerHeight)}px`;
    popup.style.display = "flex"
    inputName.value = "";
    inputName.focus();
});

canvas.addEventListener("mousedown",(e)=>{
    if(e.button !== 0) return;
    closepopup();
        const word = screenWord(e.clientX , e.clientY);
        const clickNode = getNodeId(word.x , word.y);
        
        if(clickNode){
            if(mode === "CONNECT"){
                if(clickNode.id !== selectedId){
                    pandingId = clickNode.id;
                    popupDistric.style.display = "flex";
                    penghubung.value = "";
                    penghubung.focus();
                }
                mode = "NORMAL";
                updatePopup();
                draw();
                return;
            }
            if(mode === "FIND_PATH"){
                if(clickNode.id !== selectedId){
                    findStore(selectedId,clickNode.id);
                    selectedId = null;
                }
                mode = "NORMAL";
                updatePopup();
                draw();
                return;
            }
            start.clear();
            end.clear();
            selectedId = clickNode.id;
            isDragNode = true;
            dragStartX = word.x - clickNode.x;
            dragStartY = word.y - clickNode.y
        }else{
            selectedId = null;
            mode = "NORMAL";
            start.clear();
            end.clear();
            isPanning = true;
            dragStartX = e.clientX - officeX;
            dragStartY = e.clientY - officeY;
        }
    
    updatePopup();
    draw();
});

window.addEventListener("mousemove",(e)=>{
    if(isDragNode && selectedId){
        const word = screenWord(e.clientX , e.clientY);
        const node = nodes.find(n=>n.id === selectedId);
        if(node){
            node.x = word.x - dragStartX;
            node.y = word.y - dragStartY;
            draw();
        }
    }else if(isPanning){
        officeX = e.clientX - dragStartX;
        officeY = e.clientY - dragStartY;
        draw();
    }
});

window.addEventListener("mouseup",(e)=>{
    if(isDragNode){
        savePopup();
    }
    isDragNode = false;
    isPanning = false
});

window.addEventListener("wheel",(e)=>{
    if(e.ctrlKey){
        e.preventDefault();
        const zoom = e.deltaY < 0 ? 1.1 : 0.9;
        const oldSlice = slice;
        slice =  Math.min(Math.max(slice  * zoom , 0.3),3);

        officeX = e.clientX - (e.clientX - officeX) * (slice / oldSlice);
        officeY = e.clientY - (e.clientY - officeY) * (slice / oldSlice);
        
        draw();
    }
},{passive:false});



//membaut fungsi function
function closepopup(){
    popup.style.display = "none";
    popupDistric.style.display = "none";
}

function screenWord(xx,yy){
    return{
        x:(xx - officeX) / slice,
        y:(yy - officeY) / slice,
    }
}

function updatePopup(){
    const hanaslaed = selectedId !== null;
    route.disabled = !hanaslaed;
    BtbLink.disabled = !hanaslaed;
    remove.disabled = !hanaslaed;

    if(mode === "CONNECT"){
        BtbLink.classList.add("active");
    }else{
        BtbLink.classList.remove('active');
    }

    if(mode === "FIND_PATH"){
        route.classList.add("active");
    }else{
        route.classList.remove('active');
    }
}

function getNodeId(wx,wy){
    for(let i = nodes.length -1 ; i >=0 ; i--){
        const n = nodes[i];
        const dist = Math.hypot(wx - n.x , wy - n.y);
        if(dist <= radius) return n;
    }
    return null;
}

function savePopup(){
    localStorage.setItem("nodes dan edges", JSON.stringify({nodes,edges}));
}

function createPopup(){
    const label = inputName.value.trim();
    if(!label)return;
    const newCode ={
        id : Date.now().toString(),
        label,
        x : panding.x,
        y : panding.y,
    }
    nodes.push(newCode);
    closepopup();
    savePopup();
    draw()
};


function apllaying(){
    const weight = parseFloat(penghubung.value);
    if(isNaN(weight) || weight <=0 || !selectedId || !pandingId) return;
    const exitingIndex = edges.findIndex(edge=>
        (edge.from === selectedId && edge.to === pandingId) ||
        (edge.from === pandingId && edge.to === selectedId)
    );
    if(exitingIndex !== -1){
        edges.splice(exitingIndex,1);
    }
    edges.push({
        from : selectedId,
        to : pandingId,
        weight
    });

    pandingId = null;
    savePopup();
    updatePopup();
    closepopup();
    draw();

}

function deleteNodes(){
    if(!selectedId) return;
    nodes = nodes.filter(n=>n.id !== selectedId);
    edges = edges.filter(edge=>edge.from !== selectedId && edge.to !== selectedId);
    selectedId = null;
    mode = "NORMAL";
    start.clear();
    end.clear();
    savePopup();
    updatePopup();
    draw();
}

function findStore(startId ,endId){
    const ditance = {};
    const previde = {};
    const edgeUsed = {};
    const unvised = new Set();

    nodes.forEach(n=>{
        ditance[n.id]=Infinity;
        previde[n.id]=null;
        unvised.add(n.id);
    })

    ditance[startId] = 0;
    while(unvised.size > 0){
        let currentId = null;
        unvised.forEach(id=>{
            if(currentId === null || ditance[id] < ditance [currentId]){
                currentId = id
            }
        });
        if(currentId === null || ditance[currentId] === Infinity)break;
        if(currentId === endId) break;
        unvised.delete(currentId);
        edges.forEach((edge,idx)=>{
            let night = null;
            if(edge.from === currentId) night = edge.to;
            else if(edge.to === currentId) night = edge.from;
            if(night && unvised.has(night)){
                const alt = ditance[currentId] + Number(edge.weight);
                if(alt< ditance[night]){
                    ditance[night] = alt;
                    previde [night] = currentId;
                    edgeUsed[night] = idx
                }
            }
        })
    }
    if(ditance[endId]=== Infinity){
        alert("tidak ditemukan jaluyrnya");
        return
    }

    start.clear();
    end.clear();

    let cur = endId;
    while(cur !==null){
        start.add(cur);
        if(edgeUsed[cur] !== undefined) end.add(edgeUsed[cur]);
        cur = previde[cur]
    }
}


//membuat fungsi popup
create.addEventListener("click",createPopup);
inputName.addEventListener("keydown",(e)=>{
    if(e.key === "Enter") createPopup();
    if(e.key === "Escape") closepopup();
});
confrim.addEventListener("click",apllaying);
penghubung.addEventListener("keydown",(e)=>{
    if(e.key === "Enter") apllaying();
    if(e.key === "Escape") closepopup();
})


//mmebuat fungsi 5 button
save.addEventListener("click",()=>{
    const link = document.createElement("a");
    link.download = "result.png";
    link.href =  canvas.toDataURL("image/png");
    link.click();
});

BtbLink.addEventListener("click",()=>{
    if(!selectedId)return;
    mode = mode === "CONNECT" ? "NORMAL" : "CONNECT";
    updatePopup();
    draw();
});

route.addEventListener("click",()=>{
    if(!selectedId) return;
    mode = mode === "FIND_PATH" ? "NORNAL" : "FIND_PATH";
    updatePopup();
    draw();
})

remove.addEventListener("click",deleteNodes);

reset.addEventListener("click",()=>{
    nodes = [];
    start.clear();
    end.clear();
    selectedId = null;
    pandingId = null;
    savePopup();
    draw();
});




loadRect();
updatePopup();
drawCanvas();