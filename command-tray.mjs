export function bindCommandTray(root, location){
 const backdrop=root.querySelector('[data-command-dismiss]');
 root.addEventListener('click',event=>{
  if(root.hidden||event.target!==backdrop)return;
  event.preventDefault();
  event.stopPropagation();
  location.hash='map';
 });
}
