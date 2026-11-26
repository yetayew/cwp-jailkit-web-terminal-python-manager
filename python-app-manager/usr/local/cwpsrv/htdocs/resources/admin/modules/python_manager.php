<?php
// Include the handler
require_once("/usr/local/cwpsrv/htdocs/resources/admin/include/modules/python/PythonHandler.php");

// Create handler instance
$handler = new PythonHandler();





// Render dashboard
$handler->render_dashboard();

?>
