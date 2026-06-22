"use strict";
/*
 * ATTENTION: An "eval-source-map" devtool has been used.
 * This devtool is neither made for production nor for readable output files.
 * It uses "eval()" calls to create a separate source file with attached SourceMaps in the browser devtools.
 * If you are trying to read the output file, select a different devtool (https://webpack.js.org/configuration/devtool/)
 * or disable the default devtool with "devtool: false".
 * If you are looking for production-ready output files, see mode: "production" (https://webpack.js.org/configuration/mode/).
 */
exports.id = "vendor-chunks/ml-array-median";
exports.ids = ["vendor-chunks/ml-array-median"];
exports.modules = {

/***/ "(ssr)/./node_modules/ml-array-median/lib-es6/index.js":
/*!*******************************************************!*\
  !*** ./node_modules/ml-array-median/lib-es6/index.js ***!
  \*******************************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

eval("__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   \"default\": () => (/* binding */ median)\n/* harmony export */ });\n/* harmony import */ var is_any_array__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! is-any-array */ \"(ssr)/./node_modules/is-any-array/lib-esm/index.js\");\n/* harmony import */ var median_quickselect__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! median-quickselect */ \"(ssr)/./node_modules/median-quickselect/lib/median-quickselect.min.js\");\n/* harmony import */ var median_quickselect__WEBPACK_IMPORTED_MODULE_1___default = /*#__PURE__*/__webpack_require__.n(median_quickselect__WEBPACK_IMPORTED_MODULE_1__);\n\n\n\nfunction median(input) {\n  if (!(0,is_any_array__WEBPACK_IMPORTED_MODULE_0__.isAnyArray)(input)) {\n    throw new TypeError('input must be an array');\n  }\n\n  if (input.length === 0) {\n    throw new TypeError('input must not be empty');\n  }\n\n  return median_quickselect__WEBPACK_IMPORTED_MODULE_1___default()(input.slice());\n}\n\n\n//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiKHNzcikvLi9ub2RlX21vZHVsZXMvbWwtYXJyYXktbWVkaWFuL2xpYi1lczYvaW5kZXguanMiLCJtYXBwaW5ncyI6Ijs7Ozs7OztBQUEwQztBQUNTOztBQUVuRDtBQUNBLE9BQU8sd0RBQVU7QUFDakI7QUFDQTs7QUFFQTtBQUNBO0FBQ0E7O0FBRUEsU0FBUyx5REFBaUI7QUFDMUI7O0FBRTZCIiwic291cmNlcyI6WyJDOlxcdHVnYXMgdGprdFxcU0lHQVAtc2Vrb2xhaFxcbm9kZV9tb2R1bGVzXFxtbC1hcnJheS1tZWRpYW5cXGxpYi1lczZcXGluZGV4LmpzIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IGlzQW55QXJyYXkgfSBmcm9tICdpcy1hbnktYXJyYXknO1xuaW1wb3J0IHF1aWNrU2VsZWN0TWVkaWFuIGZyb20gJ21lZGlhbi1xdWlja3NlbGVjdCc7XG5cbmZ1bmN0aW9uIG1lZGlhbihpbnB1dCkge1xuICBpZiAoIWlzQW55QXJyYXkoaW5wdXQpKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignaW5wdXQgbXVzdCBiZSBhbiBhcnJheScpO1xuICB9XG5cbiAgaWYgKGlucHV0Lmxlbmd0aCA9PT0gMCkge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ2lucHV0IG11c3Qgbm90IGJlIGVtcHR5Jyk7XG4gIH1cblxuICByZXR1cm4gcXVpY2tTZWxlY3RNZWRpYW4oaW5wdXQuc2xpY2UoKSk7XG59XG5cbmV4cG9ydCB7IG1lZGlhbiBhcyBkZWZhdWx0IH07XG4iXSwibmFtZXMiOltdLCJpZ25vcmVMaXN0IjpbMF0sInNvdXJjZVJvb3QiOiIifQ==\n//# sourceURL=webpack-internal:///(ssr)/./node_modules/ml-array-median/lib-es6/index.js\n");

/***/ })

};
;