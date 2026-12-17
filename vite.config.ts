import vinext from "vinext";
import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
export default defineConfig({
 server:{host:"127.0.0.1",port:5173,strictPort:true},
 plugins:[vinext(),cloudflare({
  viteEnvironment:{name:"rsc",childEnvironments:["ssr"]},
  inspectorPort:false,configPath:"./wrangler.jsonc"
 })]
});
