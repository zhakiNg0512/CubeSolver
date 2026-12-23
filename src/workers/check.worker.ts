import { check } from "../core/check";
self.onmessage = ({ data: { s, suggest, id } }) => {
  try {
    postMessage({ ...check(s, suggest), id });
  } catch {
    postMessage({ id, message: "校验异常，请重试", cells: [] });
  }
};
