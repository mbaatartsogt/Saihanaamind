// Metro тохиргоо.
// Апп нь npm workspace-ийн гадна (React 19 / вэб React 18 зөрөхгүйн тулд) тул
// @volt/shared-ийг (../../packages/shared, symlink) өөрөө харуулна.
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const projectRoot = __dirname;
const sharedRoot = path.resolve(projectRoot, "../../packages/shared");

const config = getDefaultConfig(projectRoot);

config.watchFolders = [...(config.watchFolders ?? []), sharedRoot];

// shared/dist доторх "zod" гэх мэт import-уудыг аппын node_modules-оос хайна
// (монорепогийн root node_modules-ыг Metro харахгүй).
const defaultResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolve = defaultResolve ?? context.resolveRequest;
  if (context.originModulePath.startsWith(sharedRoot) && !moduleName.startsWith(".")) {
    return resolve({ ...context, originModulePath: path.join(projectRoot, "package.json") }, moduleName, platform);
  }
  return resolve(context, moduleName, platform);
};

module.exports = config;
