/*
    WigglePanel.jsx
    Dockable ScriptUI panel for Adobe After Effects.
    Applies a loopable, smoothed wiggle-style expression to selected properties.
*/

(function WigglePanel(thisObj) {
    var SCRIPT_NAME = "Wiggle Panel";

    function trim(text) {
        return String(text).replace(/^\s+|\s+$/g, "");
    }

    function safeNumber(value, fallback) {
        var number = parseFloat(value);
        return isFinite(number) ? number : fallback;
    }

    function numberFromField(field, label, minimum, allowZero) {
        var raw = trim(field.text);
        var value = parseFloat(raw);
        var valid = raw !== "" && isFinite(value) && (allowZero ? value >= minimum : value > minimum);
        if (!valid) {
            throw new Error(label + " 값을 확인해 주세요.");
        }
        return value;
    }

    function addUnique(list, item) {
        var i;
        for (i = 0; i < list.length; i++) {
            if (list[i] === item) return;
        }
        list.push(item);
    }

    function collectProperties(items, output) {
        var i, item, j;
        for (i = 0; i < items.length; i++) {
            item = items[i];
            if (!item) continue;
            try {
                if (item.canSetExpression === true) addUnique(output, item);
            } catch (ignoreCanSet) {}
            try {
                if (item.numProperties && item.numProperties > 0) {
                    for (j = 1; j <= item.numProperties; j++) {
                        collectProperties([item.property(j)], output);
                    }
                }
            } catch (ignoreChildren) {}
        }
    }

    function configText(config) {
        return (config.enabled ? "1" : "0") + "," + config.amount + "," + config.speed + "," + config.smooth + "," + (config.loop ? "1" : "0") + "," + config.loopTime;
    }

    function readAxisConfigs(expression, fallback) {
        var configs = [fallback(), fallback(), fallback()];
        var match = String(expression || "").match(/WIGGLEPANEL_CONFIG:([^\r\n]+)/);
        if (!match) return configs;
        var groups = match[1].split("|"), i, parts;
        for (i = 0; i < 3 && i < groups.length; i++) {
            parts = groups[i].split(",");
            if (parts.length < 6) continue;
            configs[i] = {
                enabled: parts[0] === "1",
                amount: safeNumber(parts[1], configs[i].amount),
                speed: safeNumber(parts[2], configs[i].speed),
                smooth: safeNumber(parts[3], configs[i].smooth),
                loop: parts[4] === "1",
                loopTime: safeNumber(parts[5], configs[i].loopTime)
            };
        }
        return configs;
    }

    function expressionFor(configs, scalarAxis) {
        var lines = [];
        var marker = "// WIGGLEPANEL_CONFIG:" + configText(configs[0]) + "|" + configText(configs[1]) + "|" + configText(configs[2]);
        lines.push(marker);
        lines.push("var wpAmount = [" + configs[0].amount + "," + configs[1].amount + "," + configs[2].amount + "]; ");
        lines.push("var wpSpeed = [" + configs[0].speed + "," + configs[1].speed + "," + configs[2].speed + "]; ");
        lines.push("var wpSmooth = [" + configs[0].smooth + "," + configs[1].smooth + "," + configs[2].smooth + "]; ");
        lines.push("var wpLoop = [" + (configs[0].loop ? "true" : "false") + "," + (configs[1].loop ? "true" : "false") + "," + (configs[2].loop ? "true" : "false") + "]; ");
        lines.push("var wpLoopTime = [" + configs[0].loopTime + "," + configs[1].loopTime + "," + configs[2].loopTime + "]; ");
        lines.push("var wpEnabled = [" + (configs[0].enabled ? "true" : "false") + "," + (configs[1].enabled ? "true" : "false") + "," + (configs[2].enabled ? "true" : "false") + "]; ");
        lines.push("var wpScalarAxis = " + scalarAxis + ";");
        lines.push("var wpPi2 = Math.PI * 2;");
        lines.push("var wpIsArray = (value instanceof Array);");
        lines.push("var wpSize = wpIsArray ? value.length : 1;");
        lines.push("var wpSamples = Math.max(1, Math.round(1 + Math.max(wpSmooth[0], wpSmooth[1], wpSmooth[2]) / 100 * 8));");
        lines.push("var wpWindow = Math.max(wpSmooth[0] <= 0 ? 0 : (wpSmooth[0] / 100) * (0.5 / Math.max(wpSpeed[0], 0.001)), wpSmooth[1] <= 0 ? 0 : (wpSmooth[1] / 100) * (0.5 / Math.max(wpSpeed[1], 0.001)), wpSmooth[2] <= 0 ? 0 : (wpSmooth[2] / 100) * (0.5 / Math.max(wpSpeed[2], 0.001))); ");
        lines.push("function wpPeriodicTime(t, d) { if (!wpLoop[d]) return t; return (t % wpLoopTime[d] + wpLoopTime[d]) % wpLoopTime[d]; }");
        lines.push("function wpUnit(t, d) {");
        lines.push("  if (wpSpeed[d] <= 0) return 0;");
        lines.push("  var total = 0, weight = 0, octave;");
        lines.push("  for (octave = 0; octave < 3; octave++) {");
        lines.push("    seedRandom(918273 + d * 101 + octave * 1009, true);");
        lines.push("    var phase = random(0, wpPi2);");
        lines.push("    var cycles = wpLoop[d] ? Math.max(1, Math.round(wpSpeed[d] * wpLoopTime[d] * (octave + 1))) : wpSpeed[d] * Math.pow(2, octave);");
        lines.push("    var wave = Math.sin(wpPi2 * cycles * t / (wpLoop[d] ? wpLoopTime[d] : 1) + phase);");
        lines.push("    var w = 1 / Math.pow(2, octave); total += wave * w; weight += w;");
        lines.push("  }");
        lines.push("  return total / weight;");
        lines.push("}");
        lines.push("function wpSample(t) {");
        lines.push("  var result = [], d, axis;");
        lines.push("  for (d = 0; d < wpSize; d++) { axis = wpIsArray ? d : wpScalarAxis; result[d] = wpEnabled[axis] ? wpUnit(wpPeriodicTime(t, axis), axis) * wpAmount[axis] : 0; }");
        lines.push("  return result;");
        lines.push("}");
        lines.push("var wpOffset = [], wpCount = 0, wpIndex;");
        lines.push("for (wpIndex = 0; wpIndex < wpSamples; wpIndex++) { var wpRatio = wpSamples === 1 ? 0 : wpIndex / (wpSamples - 1); var wpPart = wpSample(time + (wpRatio * 2 - 1) * wpWindow); for (var wpDim = 0; wpDim < wpSize; wpDim++) wpOffset[wpDim] = (wpOffset[wpDim] || 0) + wpPart[wpDim]; wpCount++; }");
        lines.push("var wpOutput = [], wpDim2; for (wpDim2 = 0; wpDim2 < wpSize; wpDim2++) wpOutput[wpDim2] = (wpIsArray ? value[wpDim2] : value) + wpOffset[wpDim2] / wpCount;");
        lines.push("if (wpIsArray) wpOutput; else wpOutput[0];");
        return lines.join("\n");
    }

    function activeComp() {
        var item = app.project ? app.project.activeItem : null;
        if (!item || !(item instanceof CompItem)) {
            throw new Error("활성 컴포지션을 먼저 열어 주세요.");
        }
        return item;
    }

    function applyExpression(amountField, speedField, smoothField, loopCheck, loopTimeField, axisX, axisY, axisZ) {
        var comp = activeComp();
        var amount = numberFromField(amountField, "Amount", 0, true);
        var speed = numberFromField(speedField, "Speed", 0, true);
        var smooth = numberFromField(smoothField, "Smooth", 0, true);
        if (smooth > 100) throw new Error("Smooth는 0~100 사이여야 합니다.");
        var loopTime = numberFromField(loopTimeField, "Loop Time", 0, false);
        var targets = [];
        collectProperties(comp.selectedProperties, targets);
        if (targets.length === 0) throw new Error("Expression을 적용할 수 있는 프로퍼티를 선택해 주세요.");
        var applied = 0;
        app.beginUndoGroup(SCRIPT_NAME + " Apply");
        try {
            for (var i = 0; i < targets.length; i++) {
                try {
                    var propertyName = String(targets[i].name).toLowerCase();
                    var scalarAxis = propertyName.indexOf("y rotation") >= 0 || propertyName.indexOf("y position") >= 0 ? 1 : (propertyName.indexOf("z rotation") >= 0 || propertyName.indexOf("z position") >= 0 ? 2 : 0);
                    var fallback = function () { return { enabled: false, amount: amount, speed: speed, smooth: smooth, loop: loopCheck.value, loopTime: loopTime }; };
                    var configs = readAxisConfigs(targets[i].expression, fallback);
                    var newConfig = { enabled: true, amount: amount, speed: speed, smooth: smooth, loop: loopCheck.value, loopTime: loopTime };
                    var isArrayProperty = false;
                    try { isArrayProperty = targets[i].value instanceof Array; } catch (ignoreArray) {}
                    if (isArrayProperty) {
                        if (axisX.value) configs[0] = newConfig;
                        if (axisY.value) configs[1] = newConfig;
                        if (axisZ.value) configs[2] = newConfig;
                    } else {
                        var scalarEnabled = scalarAxis === 0 ? axisX.value : (scalarAxis === 1 ? axisY.value : axisZ.value);
                        if (!scalarEnabled) continue;
                        configs[scalarAxis] = newConfig;
                    }
                    var expr = expressionFor(configs, scalarAxis);
                    targets[i].expression = expr;
                    applied++;
                } catch (ignoreProperty) {}
            }
        } finally {
            app.endUndoGroup();
        }
        if (applied === 0) throw new Error("선택한 프로퍼티에 Expression을 적용하지 못했습니다.");
        return applied;
    }

    function removeExpressions() {
        var comp = activeComp();
        var targets = [];
        collectProperties(comp.selectedProperties, targets);
        if (targets.length === 0) throw new Error("Expression을 제거할 프로퍼티를 선택해 주세요.");
        var removed = 0;
        app.beginUndoGroup(SCRIPT_NAME + " Remove");
        try {
            for (var i = 0; i < targets.length; i++) {
                try {
                    if (targets[i].expression !== "") {
                        targets[i].expression = "";
                        removed++;
                    }
                } catch (ignoreProperty) {}
            }
        } finally {
            app.endUndoGroup();
        }
        return removed;
    }

    function refreshGraph(graph) {
        if (!graph) return;
        try { graph.notify("onDraw"); } catch (ignore) {}
        try { graph.window.update(); } catch (ignoreUpdate) {}
    }

    function buildPreviewGraph(graph, amountField, speedField, smoothField, loopCheck, loopTimeField, axisX, axisY, axisZ) {
        graph.onDraw = function () {
            var g = this.graphics;
            var width = Math.max(40, this.size[0]);
            var height = Math.max(40, this.size[1]);
            var left = 1;
            var top = 1;
            var right = width - 2;
            var bottom = height - 2;
            var centerX = width / 2;
            var centerY = height / 2;
            var bg = g.newBrush(g.BrushType.SOLID_COLOR, [0.055, 0.09, 0.11, 1]);
            var borderPen = g.newPen(g.PenType.SOLID_COLOR, [0.25, 0.39, 0.42, 1], 1);
            var axisPen = g.newPen(g.PenType.SOLID_COLOR, [0.33, 0.50, 0.54, 1], 1);
            var wavePen = g.newPen(g.PenType.SOLID_COLOR, [0.25, 0.82, 1.0, 1], 2);
            var originBrush = g.newBrush(g.BrushType.SOLID_COLOR, [0.96, 0.96, 0.96, 1]);
            var endBrush = g.newBrush(g.BrushType.SOLID_COLOR, [1.0, 0.58, 0.20, 1]);
            g.newPath();
            g.rectPath(0, 0, width, height);
            g.fillPath(bg);

            g.newPath();
            g.rectPath(left, top, right, bottom);
            g.strokePath(borderPen);

            g.newPath();
            g.moveTo(centerX, top);
            g.lineTo(centerX, bottom);
            g.moveTo(left, centerY);
            g.lineTo(right, centerY);
            g.strokePath(axisPen);

            var amount = Math.max(0, safeNumber(amountField.text, 1));
            var speed = Math.max(0, safeNumber(speedField.text, 0.5));
            var smooth = Math.max(0, Math.min(100, safeNumber(smoothField.text, 30)));
            var loopTime = Math.max(0.01, safeNumber(loopTimeField.text, 2));
            var looping = loopCheck.value;
            var samples = Math.max(1, Math.round(1 + smooth / 100 * 8));
            var sampleWindow = smooth <= 0 || speed <= 0 ? 0 : (smooth / 100) * (0.5 / speed);
            var duration = looping ? loopTime : (speed > 0 ? 2 / speed : 2);
            var phases = [
                [0.63, 2.21, 4.36],
                [1.57, 3.74, 5.18],
                [2.48, 4.91, 0.92]
            ];
            var enabled = [axisX.value, axisY.value, axisZ.value];

            function periodicTime(t) {
                if (!looping) return t;
                return (t % loopTime + loopTime) % loopTime;
            }

            function unitValue(t, axis) {
                if (speed <= 0) return 0;
                var total = 0;
                var weight = 0;
                var octave;
                for (octave = 0; octave < 3; octave++) {
                    var cycles = looping ? Math.max(1, Math.round(speed * loopTime * (octave + 1))) : speed * Math.pow(2, octave);
                    var wave = Math.sin(Math.PI * 2 * cycles * t / (looping ? loopTime : 1) + phases[axis][octave]);
                    var octaveWeight = 1 / Math.pow(2, octave);
                    total += wave * octaveWeight;
                    weight += octaveWeight;
                }
                return total / weight;
            }

            function smoothedValue(t, axis) {
                if (!enabled[axis]) return 0;
                var total = 0;
                var j;
                for (j = 0; j < samples; j++) {
                    var ratio = samples === 1 ? 0 : j / (samples - 1);
                    var sampleTime = periodicTime(t + (ratio * 2 - 1) * sampleWindow);
                    total += unitValue(sampleTime, axis);
                }
                return total / samples * amount;
            }

            var baseX = smoothedValue(0, 0);
            var baseY = smoothedValue(0, 1);
            var baseZ = smoothedValue(0, 2);
            var pathX = [];
            var pathY = [];
            var maxX = 0;
            var maxY = 0;
            var endX = centerX;
            var endY = centerY;
            var i, t, anchor, offsetX, offsetY, offsetZ, projectedX, projectedY, x, y;
            for (i = 0; i <= 180; i++) {
                t = duration * i / 180;
                anchor = Math.cos(Math.PI * 2 * t / duration);
                offsetX = smoothedValue(t, 0) - baseX * anchor;
                offsetY = smoothedValue(t, 1) - baseY * anchor;
                offsetZ = smoothedValue(t, 2) - baseZ * anchor;
                projectedX = offsetX;
                projectedY = offsetY;
                pathX[i] = projectedX;
                pathY[i] = projectedY;
                maxX = Math.max(maxX, Math.abs(projectedX));
                maxY = Math.max(maxY, Math.abs(projectedY));
            }

            var scaleX = maxX > 0.0001 ? width * 0.43 / maxX : 1000000;
            var scaleY = maxY > 0.0001 ? height * 0.43 / maxY : 1000000;
            var graphScale = Math.min(scaleX, scaleY);
            if (graphScale >= 1000000) graphScale = 1;

            g.newPath();
            for (i = 0; i <= 180; i++) {
                x = centerX + pathX[i] * graphScale;
                y = centerY - pathY[i] * graphScale;
                x = Math.max(left + 2, Math.min(right - 2, x));
                y = Math.max(top + 2, Math.min(bottom - 2, y));
                if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
                endX = x;
                endY = y;
            }
            g.strokePath(wavePen);

            g.newPath();
            g.ellipsePath(centerX - 3, centerY - 3, 6, 6);
            g.fillPath(originBrush);

            g.newPath();
            g.ellipsePath(endX - 3, endY - 3, 6, 6);
            g.fillPath(endBrush);
        };
        refreshGraph(graph);
    }

    function buildUI(panel) {
        panel.orientation = "column";
        panel.alignChildren = ["fill", "top"];
        panel.spacing = 6;
        panel.margins = 10;
        panel.minimumSize = [270, 480];

        var fields = panel.add("panel", undefined, "Wiggle Settings");
        fields.orientation = "column";
        fields.alignChildren = ["fill", "top"];
        fields.margins = 10;

        var graph = null;

        function redrawPreview() {
            refreshGraph(graph);
        }

        function row(label, initial, sliderMinimum, sliderMaximum, inputMinimum, inputMaximum) {
            var group = fields.add("group");
            group.alignment = ["fill", "top"];
            group.spacing = 6;
            var labelControl = group.add("statictext", undefined, label);
            labelControl.preferredSize = [72, 20];
            var slider = group.add("slider", undefined, initial, sliderMinimum, sliderMaximum);
            slider.alignment = ["fill", "center"];
            slider.minimumSize = [55, 18];
            var input = group.add("edittext", undefined, initial);
            input.preferredSize = [48, 22];
            input.alignment = ["right", "top"];
            slider.onChanging = function () {
                var value = Math.round(slider.value * 10) / 10;
                input.text = value.toFixed(1);
                redrawPreview();
            };
            input.onChanging = function () {
                var value = parseFloat(input.text);
                if (!isFinite(value)) return;
                slider.value = Math.max(sliderMinimum, Math.min(sliderMaximum, value));
                redrawPreview();
            };
            input.onChange = function () {
                var value = safeNumber(input.text, initial);
                if (inputMinimum !== null && inputMinimum !== undefined) value = Math.max(inputMinimum, value);
                if (inputMaximum !== null && inputMaximum !== undefined) value = Math.min(inputMaximum, value);
                input.text = String(value);
                slider.value = Math.max(sliderMinimum, Math.min(sliderMaximum, value));
                redrawPreview();
            };
            return input;
        }

        var amountField = row("Amount", 1, 0, 2, 0, null);
        var speedField = row("Speed", 0.5, 0, 2, 0, null);
        var smoothField = row("Smooth (%)", 30, 0, 100, 0, 100);
        var loopCheck = fields.add("checkbox", undefined, "Loop");
        loopCheck.value = false;
        var loopTimeField = row("Loop Time", 2, 0, 10, 0.001, null);
        var axisGroup = fields.add("group");
        axisGroup.add("statictext", undefined, "Axes");
        var axisX = axisGroup.add("checkbox", undefined, "X");
        var axisY = axisGroup.add("checkbox", undefined, "Y");
        var axisZ = axisGroup.add("checkbox", undefined, "Z");
        axisX.value = true;
        axisY.value = true;
        axisZ.value = true;

        var previewLabel = panel.add("statictext", undefined, "Preview (X / Y)");
        previewLabel.alignment = "fill";
        graph = panel.add("customview");
        graph.alignment = ["fill", "fill"];
        graph.minimumSize = [230, 145];
        graph.preferredSize = [260, 160];
        buildPreviewGraph(graph, amountField, speedField, smoothField, loopCheck, loopTimeField, axisX, axisY, axisZ);
        loopCheck.onClick = redrawPreview;
        axisX.onClick = redrawPreview;
        axisY.onClick = redrawPreview;
        axisZ.onClick = redrawPreview;

        var buttons = panel.add("group");
        buttons.alignment = "fill";
        var applyButton = buttons.add("button", undefined, "Apply");
        var removeButton = buttons.add("button", undefined, "Remove");

        applyButton.onClick = function () {
            try {
                var count = applyExpression(amountField, speedField, smoothField, loopCheck, loopTimeField, axisX, axisY, axisZ);
                alert(count + "개 프로퍼티에 Wiggle Expression을 적용했습니다.", SCRIPT_NAME);
            } catch (error) {
                alert(error.message || error.toString(), SCRIPT_NAME);
            }
        };
        removeButton.onClick = function () {
            try {
                var count = removeExpressions();
                alert(count + "개 프로퍼티의 Expression을 제거했습니다.", SCRIPT_NAME);
            } catch (error) {
                alert(error.message || error.toString(), SCRIPT_NAME);
            }
        };

        panel.layout.layout(true);
        panel.layout.resize();
        return panel;
    }

    var panel = (thisObj instanceof Panel) ? thisObj : new Window("palette", SCRIPT_NAME, undefined, { resizeable: true });
    if (panel !== null) {
        buildUI(panel);
        if (panel instanceof Window) {
            panel.center();
            panel.show();
        }
    }
})(this);

