All controller Must be thin and all logic should be in service layer. 
Donot include the business logic in controller.
Donot Use any database or repository in controller.
Donot Add [Authorize(Policy = "*")] Attribbute in controller. Always use [Authorize] only. 