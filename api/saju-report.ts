// 이전 생성 경로에도 동일한 요청 검증과 사용량 제한을 적용한다.
import { handleService } from "../lib/server/api-bundle.mjs";
export { isAllowedOrigin } from "../lib/server/api-bundle.mjs";
export {
  resolveAIProvider,
  extractResponseJson,
  PRODUCT_INSTRUCTIONS,
} from "../lib/server/api-bundle.mjs";
export default { fetch: handleService };
