import fs from "fs"
import os from "os"
import path from "path"
import multer from "multer"
const uploadPath = path.join(os.tmpdir(), "multi-ai-resume-uploads")

if(!fs.existsSync(uploadPath)){
    fs.mkdirSync(uploadPath, { recursive: true })
}


const storage =multer.diskStorage({
    destination:(req,file,cb)=>{
        cb(null,uploadPath)
    },
    filename:(req,file,cb)=>{
        cb(null, file.originalname)
    }
})

const fileFilter = (req,file,cb)=>{
    if(file.mimetype=== "application/pdf"){
        cb(null,true)
    }else{
        cb(new Error("Only PDF files are allowed") , false)
    }
}

const upload= multer({
    storage,
    fileFilter,
    limits:{
        fileSize: 20 * 1024 * 1024
    }
})

export {upload}


//pdf -> pdf storage -> text -> llm -> agent -> prompt -> data -> save mongoDb -> resume data(score , missing skills, recommend)