import {writeFileSync} from "node:fs";
import {bundled} from "./modules.mjs";
const {listings}=await bundled("src/listings.js");
import {origin} from "../src/routes.js";
const paths=["/","/movies","/discover","/tv","/shorts","/trending",...listings.keys()];
writeFileSync("sitemap.xml",'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+paths.map(path=>"  <url><loc>"+origin+path+"</loc></url>").join("\n")+"\n</urlset>\n");
writeFileSync("robots.txt","User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: "+origin+"/sitemap.xml\n");
