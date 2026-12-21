import { spawnSync } from "node:child_process";

const { env } = process;
if (
	env.GITHUB_ACTIONS !== "true" ||
	!env.ACTIONS_ID_TOKEN_REQUEST_URL ||
	!env.ACTIONS_ID_TOKEN_REQUEST_TOKEN
) {
	throw new Error("Publishing requires GitHub Actions OIDC (id-token: write).");
}

const tokenName = /^(?:npm_token|node_auth_token|npm_auth_token|npm_config_.*(?:_authToken|_auth|_password|_auth_token|token))$/i;
if (Object.keys(env).some((key) => tokenName.test(key) && env[key])) {
	throw new Error("Remove npm authentication tokens before publishing.");
}

// Ignore credentials from npm login, including config inherited from a script runner.
delete env.npm_config_userconfig;
const result = spawnSync("changeset", ["publish"], {
	stdio: "inherit",
	env: { ...env, NPM_CONFIG_USERCONFIG: "/dev/null" },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
