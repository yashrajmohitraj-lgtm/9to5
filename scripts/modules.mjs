// Mirror the Pages bundler's JSON module support when running Node scripts.
import {build} from "esbuild";
export async function bundled(entry) {
 const {outputFiles}=await build({entryPoints:[entry],write:false,bundle:true,format:"esm",platform:"neutral"});
 return import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].contents).toString("base64"));
}
