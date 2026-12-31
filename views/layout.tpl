<!DOCTYPE HTML>
<html>
<head>
    <meta content="text/html; charset=UTF-8" http-equiv="content-type" py:replace="''"/>
    <title>{{title}}</title>
    <script type="text/javascript" src="javascript/jquery-3.7.1.min.js"></script>
    <script type="text/javascript" src="javascript/jquery.dataTables.min.js"></script>
    <script type="text/javascript" src="javascript/uPlot.iife.min.js"></script>
    <script type="text/javascript" src="javascript/doublespec_plot.js"></script>

<link rel="stylesheet" href="css/bootstrap.min.css">
<link rel="stylesheet" href="css/bootstrap-responsive.min.css">
<link rel="stylesheet" href="css/uPlot.min.css">
<link rel="stylesheet" href="css/busy.css">

<style type="text/css">
#gen_s2n { width: 1000px; }
#gen_s2n label { width: 150px; }
#gen_s2n th { background: #d9edf7 }
#dialog { padding: 0; color: inherit; }
#dialog::backdrop { background: #000; opacity: 0.8; }
.plot_tooltip { display: none; position: absolute; padding: 4px 8px; background: #fff; border: 1px solid #999; border-radius: 3px; white-space: nowrap; pointer-events: none; z-index: 100; }
.plot_reset { display: none; position: absolute; top: -26px; right: 20px; z-index: 101; }
#gen_s2n label.error, #gen_s2n input.submit { margin-left: 5px; }
</style>


</head>
<body>
{{!base}}

<div class="row">
  <div class="span2"  id="bysy_indicator">Computing ...</div>
</div>
<div class="row">
  <div class="span2">
  <input id="s2nbtn" type="submit" class="button btn-primary"
    value="Show signal to noise"/>
    </div>
  <div class="span2">
  <input id="ctsbtn" type="submit" class="button btn-primary"
    value="Show counts"/>
  </div>
  <div class="span2 offset1">
  <input id="ctstabbtn" type="submit" class="button btn-primary"
     value="Show table of counts"/>
  </div>
</div>
<div class="row ">
  <div id="expmeterdiv" class="span2"></div>
  <div id="spacediv" class="span2"></div>
  <div id="i2ctsdiv" class="span3"></div>
</div>
<div class="row ">
  <div   id="s2n" class="span11" style="width: 1000px"></div>
</div>
<div class="row ">
  <div  class="span11" id="cts" style="width: 1000px"></div>
</div>
<div class="row ">
  <div id="ctstabdiv" class="span11"></div>
</div>
 <div id="divtabdownload">

 </div>

 <hr>
 <p>Email comments, questions to <email>holden@ucolick.org</email></p>
</body>
</html>
