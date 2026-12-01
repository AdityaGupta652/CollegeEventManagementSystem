
router.get('/:id', getStudentById);
router.post('/', registerStudent);
router.post('/login', loginStudent);


module.exports = router;