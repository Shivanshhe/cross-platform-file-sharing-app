// Sets the Windows .exe icon and version info without Wine (works when building on Linux/Mac).
const path = require('path');
const fs = require('fs');
exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== 'win32') return;
  const ResEdit = await import('resedit');
  const pngToIco = (await import('png-to-ico')).default;
  const PE = await import('pe-library');
  const exe = path.join(ctx.appOutDir, `${ctx.packager.appInfo.productFilename}.exe`);
  const ico = await pngToIco(path.join(__dirname, 'build', 'icon.png'));
  const exeData = PE.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true });
  const res = PE.NtExecutableResource.from(exeData);
  const iconFile = ResEdit.Data.IconFile.from(ico);
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, 1, 1033, iconFile.icons.map(i => i.data));
  const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
  const v = ctx.packager.appInfo.version.split('.').map(Number);
  vi.setFileVersion(v[0], v[1], v[2], 0, 1033);
  vi.setProductVersion(v[0], v[1], v[2], 0, 1033);
  vi.setStringValues({ lang: 1033, codepage: 1200 }, {
    FileDescription: 'Orbit Share', ProductName: 'Orbit Share', CompanyName: 'Orbit Share',
    OriginalFilename: 'Orbit Share.exe', InternalName: 'Orbit Share', LegalCopyright: `Copyright © ${new Date().getFullYear()} Orbit Share`,
  });
  vi.outputToResourceEntries(res.entries);
  res.outputResource(exeData);
  fs.writeFileSync(exe, Buffer.from(exeData.generate()));
  console.log('  • set icon + version info on', path.basename(exe));
};
