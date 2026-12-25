/** Importing a typeface gives its address, the same one the stylesheet uses. */
declare module "*.woff2" {
  const url: string;
  export default url;
}
